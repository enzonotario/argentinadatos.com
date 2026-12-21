import { URL_BASE_INDEC } from '@/eph/catalogo.js'
import {
  extraerTablaIndec,
  leerClaveIndec,
} from '@/eph/extraccion/extraerEph.js'
import {
  ORDEN_SIPM,
  SELECT_SIPM,
  TABLA_SIPM,
  TIPOS_SERIE_SIPM,
} from '@/finanzas/indices/sipm/catalogo.js'

export { leerClaveIndec, URL_BASE_INDEC }

export async function extraerSipm({ token, fetchImpl = fetch, pageSize } = {}) {
  return extraerTablaIndec(TABLA_SIPM, {
    token,
    fetchImpl,
    pageSize,
    order: ORDEN_SIPM,
    select: SELECT_SIPM,
    filtros: {
      tipo_de_indicador: `in.(${TIPOS_SERIE_SIPM.join(',')})`,
    },
  })
}

export async function extraerTablasSipm({
  env = process.env,
  fetchImpl = fetch,
} = {}) {
  const token = leerClaveIndec(env)
  if (!token) {
    return { omitido: true, sipm: [] }
  }

  const sipm = await extraerSipm({ token, fetchImpl })
  return { omitido: false, sipm }
}
