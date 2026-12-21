import { URL_BASE_INDEC } from '@/eph/catalogo.js'
import {
  extraerTablaIndec,
  leerClaveIndec,
} from '@/eph/extraccion/extraerEph.js'
import {
  NIVELES_ICC,
  ORDEN_ICC,
  SELECT_ICC,
  TABLA_ICC,
  TIPOS_SERIE_ICC,
} from '@/finanzas/indices/icc/catalogo.js'

export { leerClaveIndec, URL_BASE_INDEC }

export async function extraerIcc({ token, fetchImpl = fetch, pageSize } = {}) {
  return extraerTablaIndec(TABLA_ICC, {
    token,
    fetchImpl,
    pageSize,
    order: ORDEN_ICC,
    select: SELECT_ICC,
    filtros: {
      tipo_de_indicador: `in.(${TIPOS_SERIE_ICC.join(',')})`,
      nivel: `in.(${NIVELES_ICC.join(',')})`,
    },
  })
}

export async function extraerTablasIcc({
  env = process.env,
  fetchImpl = fetch,
} = {}) {
  const token = leerClaveIndec(env)
  if (!token) {
    return { omitido: true, icc: [] }
  }

  const icc = await extraerIcc({ token, fetchImpl })
  return { omitido: false, icc }
}
