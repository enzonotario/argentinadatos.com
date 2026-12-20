import {
  extraerTablaIndec,
  leerClaveIndec,
} from '@/eph/extraccion/extraerEph.js'
import {
  ORDEN_CANASTAS,
  ORDEN_CRIANZA,
  SELECT_CANASTAS,
  TABLA_CANASTAS,
  TABLA_CRIANZA,
} from '@/finanzas/indices/canastas/catalogo.js'

export { leerClaveIndec }

export async function extraerCanastas({
  token,
  fetchImpl = fetch,
  pageSize,
} = {}) {
  return extraerTablaIndec(TABLA_CANASTAS, {
    token,
    fetchImpl,
    pageSize,
    order: ORDEN_CANASTAS,
    select: SELECT_CANASTAS,
  })
}

export async function extraerCrianza({
  token,
  fetchImpl = fetch,
  pageSize,
} = {}) {
  return extraerTablaIndec(TABLA_CRIANZA, {
    token,
    fetchImpl,
    pageSize,
    order: ORDEN_CRIANZA,
  })
}

export async function extraerTablasCanastas({
  env = process.env,
  fetchImpl = fetch,
} = {}) {
  const token = leerClaveIndec(env)
  if (!token) {
    return { omitido: true, canastas: [], crianza: [] }
  }

  const [canastas, crianza] = await Promise.all([
    extraerCanastas({ token, fetchImpl }),
    extraerCrianza({ token, fetchImpl }),
  ])

  return { omitido: false, canastas, crianza }
}
