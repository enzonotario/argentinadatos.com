import { titleCaseSpanish } from '@argentinadatos/core/src/utils/titleCaseSpanish.ts'
import axios from 'axios'
import { formatISO, isValid, parse, parseISO, startOfDay, subDays } from 'date-fns'
import { USER_AGENT } from '../../constants.ts'
import type { Diputado } from './crawlDiputados.ts'

export const DIPUTADOS_R2_FALLBACK_URL
  = 'https://pub-4c226c54890240cca628798756d01e0d.r2.dev/congreso/congreso-diputados.json'

export interface R2LegisladorRow {
  name_key?: string
  apellido?: string
  nombre?: string
  provincia?: string
  bloque?: string
  iniciaMandato?: string
  finalizaMandato?: string
  foto?: string | null
  slug?: string
  officialId?: string
}

export interface R2DiputadosPayload {
  metadata?: {
    generatedAt?: string
    camara?: string
    source?: string
    total?: number
    photos?: number
  }
  legisladores?: R2LegisladorRow[]
}

function stripDiacritics(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function normalizeCompact(value: string): string {
  return stripDiacritics(value).replace(/[^a-z0-9]+/g, '')
}

function tokenize(value: string): string[] {
  return stripDiacritics(value)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
}

export function normalizeProvinciaR2(provincia: string): string {
  const cleaned = String(provincia || '').trim()
  const compact = normalizeCompact(cleaned)
  if (compact === 'caba' || compact === 'ciudadautonomadebuenosaires') {
    return 'Ciudad de Buenos Aires'
  }
  if (compact.startsWith('tierradelfuego')) {
    return 'Tierra del Fuego'
  }
  return titleCaseSpanish(cleaned.toLowerCase())
}

function parseFechaR2(fecha?: string): string | null {
  const value = String(fecha || '').trim()
  if (!value || value.toUpperCase() === 'NA') return null

  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(value)) {
    const parsed = parse(value, 'dd/MM/yyyy', new Date())
    if (isValid(parsed)) return formatISO(parsed)
  }

  if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
    const parsed = parseISO(value)
    if (isValid(parsed)) return formatISO(parsed)
  }

  return null
}

function latestById(existing: Diputado[]): Diputado[] {
  const byId = new Map<string, Diputado>()
  for (const d of existing) {
    if (!d?.id) continue
    const prev = byId.get(d.id)
    if (
      !prev
      || String(d.periodoMandato?.inicio || '').localeCompare(String(prev.periodoMandato?.inicio || '')) > 0
    ) {
      byId.set(d.id, d)
    }
  }
  return Array.from(byId.values())
}

function matchInPool(
  row: { apellido: string, nombre: string, provincia: string, officialId?: string },
  pool: Diputado[],
): Diputado | null {
  const officialId = String(row.officialId || '').trim()
  if (officialId) {
    const byId = pool.find(c => c.id === officialId)
    if (byId) return byId
  }

  const apNorm = normalizeCompact(row.apellido)
  const nomNorm = normalizeCompact(row.nombre)
  const provNorm = normalizeCompact(row.provincia)

  // 1. Exacto: apellido + nombre + provincia
  const exact = pool.find(
    c => normalizeCompact(c.apellido) === apNorm
      && normalizeCompact(c.nombre) === nomNorm
      && normalizeCompact(c.provincia) === provNorm,
  )
  if (exact) return exact

  // 2. Exacto: apellido + nombre (cualquier provincia)
  const byFullName = pool.filter(
    c => normalizeCompact(c.apellido) === apNorm && normalizeCompact(c.nombre) === nomNorm,
  )
  if (byFullName.length === 1) return byFullName[0]!

  // 3. Mismo apellido + misma provincia + primer nombre coincidente (cubre segundos nombres/apodos)
  const rowFirstName = tokenize(row.nombre)[0]
  if (rowFirstName) {
    const byFirstName = pool.filter((c) => {
      if (normalizeCompact(c.apellido) !== apNorm) return false
      if (normalizeCompact(c.provincia) !== provNorm) return false
      const candFirstName = tokenize(c.nombre)[0]
      return candFirstName === rowFirstName
    })
    if (byFirstName.length === 1) return byFirstName[0]!
  }

  return null
}

function isDiputadoActivo(d: Diputado, nowMs: number): boolean {
  const ini = new Date(d.periodoMandato?.inicio || 0).getTime()
  const cese = new Date(d.ceseFecha || d.periodoMandato?.fin || 0).getTime()
  return Number.isFinite(ini) && Number.isFinite(cese) && ini <= nowMs && cese >= nowMs
}

function matchExistingDiputado(
  row: { apellido: string, nombre: string, provincia: string, officialId?: string, finYear?: string },
  candidates: Diputado[],
  nowMs: number,
): Diputado | null {
  // Priorizar candidatos con mandato vigente o mismo año de fin de mandato
  // para evitar cruzar homónimos con ex-diputados de mandatos anteriores
  // (ej. Guillermo Montenegro LLA 2023-2027 vs Guillermo Tristán Montenegro PRO 2017-2021).
  const activePool = candidates.filter(
    c => isDiputadoActivo(c, nowMs)
      || (row.finYear && String(c.periodoMandato?.fin || '').slice(0, 4) === row.finYear),
  )
  const activeMatch = matchInPool(row, activePool)
  if (activeMatch) return activeMatch

  return matchInPool(row, candidates)
}

function synthesizeId(apellido: string, nombre: string, provincia: string, inicio: string): string {
  const base = [apellido, nombre, provincia].map(normalizeCompact).join('|').slice(0, 40) || 'diputado'
  const year = (inicio.match(/\d{4}/) || ['0000'])[0]
  return `HCDN-GEN-${base}-${year}`
}

const MIN_FULL_ROSTER_SIZE = 240

export function mapR2LegisladoresToDiputados(
  rows: R2LegisladorRow[],
  existing: Diputado[],
  now = new Date(),
): Diputado[] {
  const candidates = latestById(existing)
  const nowMs = now.getTime()
  const nowIso = formatISO(startOfDay(now))
  const out: Diputado[] = []
  const activeIdsFromR2 = new Set<string>()
  const existingActiveIds = new Set(
    existing.filter(d => isDiputadoActivo(d, nowMs)).map(d => d.id),
  )

  for (const row of rows) {
    const apellidoRaw = String(row.apellido || '').trim()
    const nombreRaw = String(row.nombre || '').trim()
    if (!apellidoRaw || !nombreRaw) continue

    const apellido = titleCaseSpanish(apellidoRaw.toLowerCase()).replace(/"/g, '')
    const nombre = titleCaseSpanish(nombreRaw.toLowerCase()).replace(/"/g, '')
    const provincia = normalizeProvinciaR2(row.provincia || '')
    const bloque = row.bloque ? titleCaseSpanish(row.bloque.toLowerCase()) : ''
    const inicioParsed = parseFechaR2(row.iniciaMandato)
    const finParsed = parseFechaR2(row.finalizaMandato)
    const finYear = String(finParsed || '').slice(0, 4)

    const matched = matchExistingDiputado(
      { apellido, nombre, provincia, officialId: row.officialId, finYear },
      candidates,
      nowMs,
    )

    if (matched) {
      const mandatoInicio = inicioParsed || matched.periodoMandato?.inicio || null
      const mandatoFin = finParsed || matched.periodoMandato?.fin || null
      if (!mandatoInicio) continue

      const bloqueCambio = Boolean(
        bloque && normalizeCompact(bloque) !== normalizeCompact(matched.bloque || ''),
      )

      activeIdsFromR2.add(matched.id)
      out.push({
        ...matched,
        periodoMandato: {
          inicio: mandatoInicio,
          fin: mandatoFin,
        },
        ceseFecha: mandatoFin || matched.ceseFecha || '',
        bloque: bloque || matched.bloque,
        periodoBloque: bloqueCambio
          ? { inicio: nowIso, fin: mandatoFin }
          : (matched.periodoBloque || { inicio: mandatoInicio, fin: mandatoFin }),
        foto: matched.foto || row.foto || null,
      })
      continue
    }

    if (!inicioParsed) continue

    const id = String(row.officialId || '').trim()
      || synthesizeId(apellido, nombre, provincia, inicioParsed)

    activeIdsFromR2.add(id)
    out.push({
      id,
      nombre,
      apellido,
      genero: '',
      provincia,
      periodoMandato: {
        inicio: inicioParsed,
        fin: finParsed,
      },
      juramentoFecha: '',
      ceseFecha: finParsed || '',
      bloque,
      periodoBloque: {
        inicio: inicioParsed,
        fin: finParsed,
      },
      foto: row.foto || null,
    })
  }

  // Si recibimos la nómina completa (~257 diputados), cerrar ceseFecha de quienes
  // figuraban activos en existing pero ya no integran la Cámara (renuncias/rotaciones).
  if (rows.length >= MIN_FULL_ROSTER_SIZE) {
    const replacements = out.filter(d => !existingActiveIds.has(d.id))
    const yesterdayIso = formatISO(startOfDay(subDays(now, 1)))

    for (const prev of existing) {
      if (!isDiputadoActivo(prev, nowMs)) continue
      if (activeIdsFromR2.has(prev.id)) continue

      const prevProv = normalizeCompact(prev.provincia)
      const prevFinYear = String(prev.periodoMandato?.fin || '').slice(0, 4)
      const replacement = replacements.find(
        r => normalizeCompact(r.provincia) === prevProv
          && String(r.periodoMandato?.fin || '').slice(0, 4) === prevFinYear,
      )
      const ceseIso = replacement?.periodoMandato?.inicio
        ? formatISO(startOfDay(subDays(parseISO(replacement.periodoMandato.inicio), 1)))
        : yesterdayIso

      out.push({
        ...prev,
        ceseFecha: ceseIso,
        periodoBloque: {
          inicio: prev.periodoBloque?.inicio || prev.periodoMandato?.inicio || null,
          fin: ceseIso,
        },
      })
    }
  }

  return out
}

export async function fetchDiputadosFromR2Fallback(
  existing: Diputado[],
  url = DIPUTADOS_R2_FALLBACK_URL,
): Promise<Diputado[]> {
  const response = await axios.get<R2DiputadosPayload>(url, {
    timeout: 60_000,
    headers: { 'User-Agent': USER_AGENT },
  })
  const legisladores = response.data?.legisladores
  if (!Array.isArray(legisladores) || !legisladores.length) {
    throw new Error(`Fallback R2 no devolvió legisladores válidos (${url})`)
  }
  return mapR2LegisladoresToDiputados(legisladores, existing)
}
