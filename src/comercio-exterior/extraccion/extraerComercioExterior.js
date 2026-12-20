import {
  extraerTablaIndec,
  leerClaveIndec,
} from '@/eph/extraccion/extraerEph.js'
import {
  ANIO_INICIO,
  CONCURRENCIA_ANIOS,
  ORDEN_EXPORTACION,
  ORDEN_IMPORTACION,
  ORDEN_NOMENCLATURAS,
  SELECT_EXPORTACION,
  SELECT_IMPORTACION,
  TABLA_EXPORTACION,
  TABLA_IMPORTACION,
  TABLA_NOMENCLATURAS,
} from '@/comercio-exterior/catalogo.js'

export { leerClaveIndec }

async function mapPool(items, concurrencia, fn) {
  const salida = new Array(items.length)
  let siguiente = 0

  async function worker() {
    while (siguiente < items.length) {
      const indice = siguiente
      siguiente += 1
      salida[indice] = await fn(items[indice], indice)
    }
  }

  const n = Math.max(1, Math.min(concurrencia, items.length))
  await Promise.all(Array.from({ length: n }, () => worker()))
  return salida
}

export function aniosConsulta(ahora = new Date(), desde = ANIO_INICIO) {
  const hasta = ahora.getUTCFullYear()
  const anios = []
  for (let anio = desde; anio <= hasta; anio += 1) anios.push(anio)
  return anios
}

export async function extraerNomenclaturas({
  token,
  fetchImpl = fetch,
  pageSize,
} = {}) {
  return extraerTablaIndec(TABLA_NOMENCLATURAS, {
    token,
    fetchImpl,
    pageSize,
    order: ORDEN_NOMENCLATURAS,
    select: 'nombre_columna,codigo,codigo_descripcion',
  })
}

async function extraerTablaPorAnios(
  tabla,
  {
    token,
    fetchImpl,
    pageSize,
    order,
    select,
    anios,
    concurrencia = CONCURRENCIA_ANIOS,
  },
) {
  const paginas = await mapPool(anios, concurrencia, anio =>
    extraerTablaIndec(tabla, {
      token,
      fetchImpl,
      pageSize,
      order,
      select,
      filtros: { Anio: `eq.${anio}` },
    }),
  )
  return paginas.flat()
}

export async function extraerExportaciones({
  token,
  fetchImpl = fetch,
  pageSize,
  anios,
  ahora = new Date(),
  concurrencia,
} = {}) {
  return extraerTablaPorAnios(TABLA_EXPORTACION, {
    token,
    fetchImpl,
    pageSize,
    order: ORDEN_EXPORTACION,
    select: SELECT_EXPORTACION,
    anios: anios || aniosConsulta(ahora),
    concurrencia,
  })
}

export async function extraerImportaciones({
  token,
  fetchImpl = fetch,
  pageSize,
  anios,
  ahora = new Date(),
  concurrencia,
} = {}) {
  return extraerTablaPorAnios(TABLA_IMPORTACION, {
    token,
    fetchImpl,
    pageSize,
    order: ORDEN_IMPORTACION,
    select: SELECT_IMPORTACION,
    anios: anios || aniosConsulta(ahora),
    concurrencia,
  })
}

export async function extraerTablasComercioExterior({
  env = process.env,
  fetchImpl = fetch,
  ahora = new Date(),
  pageSize,
  concurrencia,
} = {}) {
  const token = leerClaveIndec(env)
  if (!token) {
    return {
      omitido: true,
      nomenclaturas: [],
      exportaciones: [],
      importaciones: [],
    }
  }

  const anios = aniosConsulta(ahora)
  const [nomenclaturas, exportaciones, importaciones] = await Promise.all([
    extraerNomenclaturas({ token, fetchImpl, pageSize }),
    extraerExportaciones({
      token,
      fetchImpl,
      pageSize,
      anios,
      concurrencia,
    }),
    extraerImportaciones({
      token,
      fetchImpl,
      pageSize,
      anios,
      concurrencia,
    }),
  ])

  return { omitido: false, nomenclaturas, exportaciones, importaciones }
}
