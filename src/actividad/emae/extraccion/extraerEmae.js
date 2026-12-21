import { URL_BASE_INDEC } from '@/eph/catalogo.js'
import {
  extraerTablaIndec,
  leerClaveIndec,
} from '@/eph/extraccion/extraerEph.js'
import {
  ORDEN_EMAE_GENERAL,
  ORDEN_EMAE_SECTORES,
  SELECT_EMAE_GENERAL,
  SELECT_EMAE_SECTORES,
  TABLA_EMAE_GENERAL,
  TABLA_EMAE_SECTORES,
} from '@/actividad/emae/catalogo.js'

export { leerClaveIndec, URL_BASE_INDEC }

export async function extraerEmaeGeneral({
  token,
  fetchImpl = fetch,
  pageSize,
} = {}) {
  return extraerTablaIndec(TABLA_EMAE_GENERAL, {
    token,
    fetchImpl,
    pageSize,
    order: ORDEN_EMAE_GENERAL,
    select: SELECT_EMAE_GENERAL,
  })
}

export async function extraerEmaeSectores({
  token,
  fetchImpl = fetch,
  pageSize,
} = {}) {
  return extraerTablaIndec(TABLA_EMAE_SECTORES, {
    token,
    fetchImpl,
    pageSize,
    order: ORDEN_EMAE_SECTORES,
    select: SELECT_EMAE_SECTORES,
  })
}

export async function extraerTablasEmae({
  env = process.env,
  fetchImpl = fetch,
} = {}) {
  const token = leerClaveIndec(env)
  if (!token) {
    return { omitido: true, general: [], sectores: [] }
  }

  const [general, sectores] = await Promise.all([
    extraerEmaeGeneral({ token, fetchImpl }),
    extraerEmaeSectores({ token, fetchImpl }),
  ])

  return { omitido: false, general, sectores }
}
