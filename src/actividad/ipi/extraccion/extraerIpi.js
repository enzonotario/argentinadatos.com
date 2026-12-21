import { URL_BASE_INDEC } from '@/eph/catalogo.js'
import {
  extraerTablaIndec,
  leerClaveIndec,
} from '@/eph/extraccion/extraerEph.js'
import {
  CUADROS_INDICE_MINERO,
  ORDEN_IPI_MANUFACTURERO,
  ORDEN_IPI_MINERO,
  SELECT_IPI_MANUFACTURERO,
  SELECT_IPI_MINERO,
  TABLA_IPI_MANUFACTURERO,
  TABLA_IPI_MINERO,
} from '@/actividad/ipi/catalogo.js'

export { leerClaveIndec, URL_BASE_INDEC }

export async function extraerIpiManufacturero({
  token,
  fetchImpl = fetch,
  pageSize,
} = {}) {
  return extraerTablaIndec(TABLA_IPI_MANUFACTURERO, {
    token,
    fetchImpl,
    pageSize,
    order: ORDEN_IPI_MANUFACTURERO,
    select: SELECT_IPI_MANUFACTURERO,
  })
}

export async function extraerIpiMinero({
  token,
  fetchImpl = fetch,
  pageSize,
} = {}) {
  return extraerTablaIndec(TABLA_IPI_MINERO, {
    token,
    fetchImpl,
    pageSize,
    order: ORDEN_IPI_MINERO,
    select: SELECT_IPI_MINERO,
    filtros: {
      cuadro_web: `in.(${CUADROS_INDICE_MINERO.join(',')})`,
    },
  })
}

export async function extraerTablasIpi({
  env = process.env,
  fetchImpl = fetch,
} = {}) {
  const token = leerClaveIndec(env)
  if (!token) {
    return { omitido: true, manufacturero: [], minero: [] }
  }

  const [manufacturero, minero] = await Promise.all([
    extraerIpiManufacturero({ token, fetchImpl }),
    extraerIpiMinero({ token, fetchImpl }),
  ])

  return { omitido: false, manufacturero, minero }
}
