import { URL_BASE_INDEC } from '@/eph/catalogo.js'
import {
  extraerTablaIndec,
  leerClaveIndec,
} from '@/eph/extraccion/extraerEph.js'
import {
  ORDEN_IPC,
  ORDEN_SALARIOS,
  TABLA_IPC,
  TABLA_SALARIOS,
  TIPOS_SERIE_IPC,
} from '@/finanzas/indices/ipc/catalogo.js'

export { leerClaveIndec, URL_BASE_INDEC }

export async function extraerIpc({ token, fetchImpl = fetch, pageSize } = {}) {
  return extraerTablaIndec(TABLA_IPC, {
    token,
    fetchImpl,
    pageSize,
    order: ORDEN_IPC,
    filtros: {
      tipo_de_indicador: `in.(${TIPOS_SERIE_IPC.join(',')})`,
    },
    select:
      'clasificador,nivel,codigo,descripcion,periodo,anio,mes,region,tipo_de_indicador,valor,valor_null',
  })
}

export async function extraerSalarios({
  token,
  fetchImpl = fetch,
  pageSize,
} = {}) {
  return extraerTablaIndec(TABLA_SALARIOS, {
    token,
    fetchImpl,
    pageSize,
    order: ORDEN_SALARIOS,
    select:
      'codigo,descripcion,periodo,anio,mes,tipo_de_indicador,valor,valor_null',
  })
}

export async function extraerTablasIpc({
  env = process.env,
  fetchImpl = fetch,
} = {}) {
  const token = leerClaveIndec(env)
  if (!token) {
    return { omitido: true, ipc: [], salarios: [] }
  }

  const [ipc, salarios] = await Promise.all([
    extraerIpc({ token, fetchImpl }),
    extraerSalarios({ token, fetchImpl }),
  ])

  return { omitido: false, ipc, salarios }
}
