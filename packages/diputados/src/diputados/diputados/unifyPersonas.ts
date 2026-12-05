/**
 * Unificación virtual de diputados reelectos.
 *
 * La HCDN asigna un `ID` nuevo por inscripción/mandato. Quien vuelve
 * (Pitrola HCDN1348 → HCDN3242, Stolbizer, etc.) aparece como personas distintas.
 *
 * Agrupamos por apellido + primer nombre + provincia con continuidad temporal
 * (gap ≤ 12 años, igual que el career del front) y reescribimos al id canónico
 * = el del mandato más reciente. Los ids viejos quedan en `idsAnteriores` y en
 * el mapa `id-aliases` (old → canonical) para redirects.
 */

import type { Diputado } from './crawlDiputados.ts'

/** Gap máximo entre mandatos para aceptar que son la misma persona. */
export const PERSONA_MAX_GAP_YEARS = 12

export type DiputadoIdAliases = Record<string, string>

function normalizeKeyPart(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
}

function primerNombre(nombre: string): string {
  const tokens = String(nombre || '').trim().split(/\s+/).filter(Boolean)
  return tokens[0] || ''
}

/** apellido|primerNombre|provincia — reelecciones suelen variar el 2º nombre. */
export function diputadoPersonKey(
  apellido: string,
  nombre: string,
  provincia: string,
): string {
  return [
    normalizeKeyPart(apellido),
    normalizeKeyPart(primerNombre(nombre)),
    normalizeKeyPart(provincia),
  ].join('|')
}

function parseYear(iso: string | null | undefined): number | null {
  if (!iso) return null
  const y = Number(String(iso).slice(0, 4))
  return Number.isFinite(y) && y > 1800 ? y : null
}

function yearsBetweenPeriods(
  a: { inicio: string | null, fin: string | null },
  b: { inicio: string | null, fin: string | null },
): number {
  const aStart = parseYear(a.inicio)
  const bStart = parseYear(b.inicio)
  if (aStart == null || bStart == null) return Number.POSITIVE_INFINITY

  const aEnd = parseYear(a.fin) ?? aStart
  const bEnd = parseYear(b.fin) ?? bStart

  if (aStart <= bEnd && bStart <= aEnd) return 0
  if (aEnd < bStart) return bStart - aEnd
  return aStart - bEnd
}

function isTemporallyCompatible(
  candidate: { inicio: string | null, fin: string | null },
  known: Array<{ inicio: string | null, fin: string | null }>,
  maxGapYears: number,
): boolean {
  if (!known.length) return true
  return known.some(k => yearsBetweenPeriods(candidate, k) <= maxGapYears)
}

function mandatoInicioMs(d: Diputado): number {
  return new Date(d.periodoMandato?.inicio || 0).getTime()
}

function preferCanonicalId(a: string, b: string): string {
  const aGen = a.startsWith('HCDN-GEN-')
  const bGen = b.startsWith('HCDN-GEN-')
  if (aGen !== bGen) return aGen ? b : a
  return a >= b ? a : b
}

type ClusterMember = {
  id: string
  inicio: string | null
  fin: string | null
}

/**
 * Construye oldId → canonicalId para reelecciones con ids HCDN distintos.
 * Solo emite entradas donde old ≠ canonical.
 */
export function buildDiputadoIdAliases(
  rows: Diputado[],
  maxGapYears: number = PERSONA_MAX_GAP_YEARS,
): DiputadoIdAliases {
  const byKey = new Map<string, Diputado[]>()
  for (const row of rows) {
    if (!row?.id) continue
    const key = diputadoPersonKey(row.apellido, row.nombre, row.provincia)
    if (!key || key.startsWith('|') || key.endsWith('|')) continue
    const list = byKey.get(key)
    if (list) list.push(row)
    else byKey.set(key, [row])
  }

  const aliases: DiputadoIdAliases = {}

  for (const group of byKey.values()) {
    const ids = [...new Set(group.map(r => String(r.id)))]
    if (ids.length < 2) continue

    // Un id por fila-resumen (último mandato de ese id) para chequear gaps.
    const byId = new Map<string, ClusterMember>()
    for (const row of group) {
      const id = String(row.id)
      const prev = byId.get(id)
      const member: ClusterMember = {
        id,
        inicio: row.periodoMandato?.inicio || null,
        fin: row.periodoMandato?.fin || row.ceseFecha || null,
      }
      if (!prev || mandatoInicioMs(row) >= new Date(prev.inicio || 0).getTime()) {
        byId.set(id, member)
      }
    }

    const members = [...byId.values()].sort(
      (a, b) => new Date(a.inicio || 0).getTime() - new Date(b.inicio || 0).getTime(),
    )

    // Cadena temporal: ir aceptando ids cuya continuidad encaje con los ya aceptados.
    const accepted: ClusterMember[] = []
    for (const m of members) {
      if (isTemporallyCompatible(m, accepted, maxGapYears)) {
        accepted.push(m)
      }
    }

    const acceptedIds = [...new Set(accepted.map(m => m.id))]
    if (acceptedIds.length < 2) continue

    // Canónico = id del mandato con inicio más reciente (tie-break: id “real” > GEN, luego lex).
    let canonical = acceptedIds[0]!
    let bestInicio = -Infinity
    for (const m of accepted) {
      const ms = new Date(m.inicio || 0).getTime()
      if (ms > bestInicio) {
        bestInicio = ms
        canonical = m.id
      }
      else if (ms === bestInicio) {
        canonical = preferCanonicalId(canonical, m.id)
      }
    }

    for (const id of acceptedIds) {
      if (id !== canonical) aliases[id] = canonical
    }
  }

  return aliases
}

export type UnifyDiputadoPersonasResult = {
  diputados: Diputado[]
  aliases: DiputadoIdAliases
}

/**
 * Reescribe `id` al canónico y agrega `idsAnteriores` en filas del canónico.
 * No toca filas cuyo id no participa de un alias.
 */
export function unifyDiputadoPersonas(
  rows: Diputado[],
  maxGapYears: number = PERSONA_MAX_GAP_YEARS,
): UnifyDiputadoPersonasResult {
  const aliases = buildDiputadoIdAliases(rows, maxGapYears)
  if (!Object.keys(aliases).length) {
    return { diputados: rows, aliases }
  }

  const anterioresByCanonical = new Map<string, Set<string>>()
  for (const [oldId, canonical] of Object.entries(aliases)) {
    let set = anterioresByCanonical.get(canonical)
    if (!set) {
      set = new Set()
      anterioresByCanonical.set(canonical, set)
    }
    set.add(oldId)
  }

  const diputados = rows.map((row) => {
    const originalId = String(row.id)
    const canonical = aliases[originalId] || originalId
    const anteriores = anterioresByCanonical.get(canonical)
    if (canonical === originalId && !anteriores?.size) {
      return row
    }

    const next: Diputado = {
      ...row,
      id: canonical,
    }

    if (anteriores?.size) {
      next.idsAnteriores = [...anteriores].sort()
    }

    // Foto: preferir la del canónico si la fila histórica apuntaba al id viejo.
    if (originalId !== canonical && row.foto && row.foto.includes(originalId)) {
      next.foto = row.foto.replace(originalId, canonical)
    }

    return next
  })

  return { diputados, aliases }
}
