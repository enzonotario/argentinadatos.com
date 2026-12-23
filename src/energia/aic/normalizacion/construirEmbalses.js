import {
  EMBALSES_POR_ID_AIC,
  EMBALSES_POR_SLUG,
} from '@/energia/aic/catalogo.js'
import {
  calcularPosicion,
  parsearDetalleEmbalse,
} from '@/energia/aic/normalizacion/parsearAic.js'
import { slugEmbalse } from '@/energia/aic/normalizacion/texto.js'

/**
 * @param {object} listaFila parsed list row
 * @param {ReturnType<typeof parsearDetalleEmbalse>} detalle
 * @param {{ fecha: string, hora: string }} captura
 */
export function construirSnapshotEmbalse(listaFila, detalle, captura) {
  const catalogo =
    EMBALSES_POR_ID_AIC.get(listaFila.aicId) ||
    EMBALSES_POR_SLUG.get(slugEmbalse(listaFila.nombre || detalle.nombre))

  const id = catalogo?.id || slugEmbalse(listaFila.nombre || detalle.nombre)
  const nombre = detalle.nombre || listaFila.nombre || catalogo?.nombre || id
  const posicion = calcularPosicion(detalle.mediciones)

  const fila = {
    id,
    nombre,
    rio: catalogo?.rio ?? null,
    lat: listaFila.lat ?? catalogo?.lat ?? null,
    lon: listaFila.lon ?? catalogo?.lon ?? null,
    fecha: captura.fecha,
    hora: captura.hora,
    ...detalle.mediciones,
    destino: detalle.destino,
    posicionNormal: posicion.posicionNormal,
    posicionBase: posicion.posicionBase,
    estado: posicion.estado,
  }

  if (detalle.otros && Object.keys(detalle.otros).length) {
    fila.otros = detalle.otros
  }

  return fila
}

/**
 * @param {object} snapshot
 */
export function filaSerieDesdeSnapshot(snapshot) {
  return {
    fecha: snapshot.fecha,
    id: snapshot.id,
    nombre: snapshot.nombre,
    nivelActual: snapshot.nivelActual ?? null,
    caudalEntrante: snapshot.caudalEntrante ?? null,
    caudalTurbinado: snapshot.caudalTurbinado ?? null,
    caudalVertido: snapshot.caudalVertido ?? null,
    caudalErogado: snapshot.caudalErogado ?? null,
    posicionNormal: snapshot.posicionNormal ?? null,
  }
}

/**
 * One row per reservoir per calendar day. Later captures of the same day win.
 * @param {object[]} existentes
 * @param {object[]} nuevos
 */
export function upsertSerieDiaria(existentes, nuevos) {
  const porClave = new Map()

  for (const fila of existentes || []) {
    if (!fila?.fecha || !fila?.id) continue
    porClave.set(`${fila.fecha}|${fila.id}`, fila)
  }
  for (const fila of nuevos || []) {
    if (!fila?.fecha || !fila?.id) continue
    porClave.set(`${fila.fecha}|${fila.id}`, fila)
  }

  return [...porClave.values()].sort((a, b) => {
    if (a.fecha !== b.fecha) return a.fecha.localeCompare(b.fecha)
    return String(a.id).localeCompare(String(b.id))
  })
}

/**
 * Keep the latest snapshot per reservoir id.
 * @param {object[]} existentes
 * @param {object[]} nuevos
 */
export function upsertSnapshot(existentes, nuevos) {
  const porId = new Map()

  for (const fila of existentes || []) {
    if (!fila?.id) continue
    porId.set(fila.id, fila)
  }
  for (const fila of nuevos || []) {
    if (!fila?.id) continue
    const previa = porId.get(fila.id)
    if (
      previa &&
      previa.fecha &&
      fila.fecha &&
      (fila.fecha < previa.fecha ||
        (fila.fecha === previa.fecha &&
          String(fila.hora || '') < String(previa.hora || '')))
    ) {
      continue
    }
    porId.set(fila.id, fila)
  }

  return [...porId.values()].sort((a, b) =>
    String(a.id).localeCompare(String(b.id)),
  )
}
