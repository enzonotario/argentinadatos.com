import type { Diputado } from './crawlDiputados.ts'
import { titleCaseSpanish } from '@argentinadatos/core/src/utils/titleCaseSpanish.ts'
import axios from 'axios'
import * as cheerio from 'cheerio'
import { formatISO, isValid, parseISO } from 'date-fns'
import { USER_AGENT } from '../../constants.ts'

export const DEQUESETRATA_DIPUTADOS_URL = 'https://dequesetrata.org/nacional/congreso/diputados/diputados'
const MAX_PAGES = 20

export interface DequesetrataRow {
  nombreCompleto: string
  bloque: string
  provincia: string
  mandato: string
  foto: string | null
}

function normalizeText(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[¨"“”'‘’`]/g, ' ')
    .replace(/[^a-z0-9\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function normalizeCompact(value: string): string {
  return normalizeText(value).replace(/\s+/g, '')
}

function stripNickname(value: string): string {
  return String(value || '')
    .replace(/[¨"“”][^¨"“”]+[¨"“”]/g, ' ')
    .replace(/'[^']+'/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function normalizeProvinciaDequesetrata(provincia: string): string {
  const clean = String(provincia || '').trim()
  const norm = normalizeText(clean)
  if (
    norm === 'ciudad autonoma de buenos aires'
    || norm === 'caba'
    || norm === 'capital federal'
  ) {
    return 'Ciudad de Buenos Aires'
  }
  if (norm.startsWith('tierra del fuego')) {
    return 'Tierra del Fuego'
  }
  return titleCaseSpanish(clean.toLowerCase())
}

function extractImageUrl(imgSrc: string | undefined): string | null {
  const raw = String(imgSrc || '').trim()
  if (!raw) return null
  if (/^https?:\/\//i.test(raw)) return raw
  try {
    const parsed = new URL(raw, 'https://dequesetrata.org')
    const nested = parsed.searchParams.get('url')
    if (nested && /^https?:\/\//i.test(nested)) return nested
  }
  catch {
    // ignore
  }
  return null
}

/**
 * Extrae las filas de diputados desde una página HTML de dequesetrata.org.
 * Exportado para tests sin red.
 */
export function parseDequesetrataPage(html: string): DequesetrataRow[] {
  const $ = cheerio.load(html)
  const rows: DequesetrataRow[] = []

  $('tbody tr').each((_, tr) => {
    const $tr = $(tr)
    const link = $tr.find('a[href*="/nacional/congreso/legisladores/"]').first()
    if (!link.length) return

    const nombreCompleto = link.find('span').last().text().replace(/\s+/g, ' ').trim()
      || link.text().replace(/\s+/g, ' ').trim()
    if (!nombreCompleto) return

    const tds = $tr.find('td')
    const bloque = tds.eq(1).text().replace(/\s+/g, ' ').trim()
    const provincia = tds.eq(2).text().replace(/\s+/g, ' ').trim()
    const mandato = tds.eq(3).text().replace(/\s+/g, ' ').trim()
    const foto = extractImageUrl($tr.find('img').first().attr('src'))

    rows.push({
      nombreCompleto,
      bloque,
      provincia,
      mandato,
      foto,
    })
  })

  return rows
}

export function parseDequesetrataMaxPage(html: string): number {
  const $ = cheerio.load(html)
  let maxPage = 1
  $('a[href*="page="]').each((_, el) => {
    const href = String($(el).attr('href') || '')
    const match = href.match(/[?&]page=(\d+)/)
    if (match) {
      const n = Number(match[1])
      if (Number.isFinite(n) && n > maxPage) maxPage = n
    }
  })
  return Math.min(maxPage, MAX_PAGES)
}

function parseIsoDate(raw: string): string | null {
  const d = parseISO(raw)
  return isValid(d) ? formatISO(d) : null
}

function parseMandatoYears(
  mandato: string,
  now = new Date(),
): { inicio: string | null, fin: string | null } {
  const match = String(mandato || '').match(/(\d{4})\s*[-–—]\s*(\d{4})/)
  if (!match) return { inicio: null, fin: null }
  const startYear = Number(match[1])
  const defaultInicio = parseISO(`${startYear}-12-10`)
  // Si es reemplazo en curso (p. ej. "2026 – 2029" antes del 10/12/2026), no poner fecha futura.
  const inicio = isValid(defaultInicio) && defaultInicio.getTime() > now.getTime()
    ? parseIsoDate(`${startYear}-01-01`)
    : parseIsoDate(`${startYear}-12-10`)
  return {
    inicio,
    fin: parseIsoDate(`${match[2]}-12-09`),
  }
}

const COMPOUND_SURNAME_PREFIXES = new Set([
  'de',
  'del',
  'la',
  'las',
  'los',
  'san',
  'santa',
  'van',
  'von',
  'di',
  'da',
])

/**
 * Divide "Nombre Apellido" en `{ nombre, apellido }` cuando no existe en `existing`.
 */
export function splitNombreCompleto(fullName: string): { nombre: string, apellido: string } {
  const cleaned = stripNickname(fullName).replace(/\s+/g, ' ').trim()
  const parts = cleaned.split(' ').filter(Boolean)
  if (parts.length <= 1) {
    return {
      nombre: '',
      apellido: titleCaseSpanish(cleaned.toLowerCase()),
    }
  }

  let surnameStart = parts.length - 1
  while (
    surnameStart > 1
    && COMPOUND_SURNAME_PREFIXES.has(normalizeText(parts[surnameStart - 1]!))
  ) {
    surnameStart--
  }

  return {
    nombre: titleCaseSpanish(parts.slice(0, surnameStart).join(' ').toLowerCase()),
    apellido: titleCaseSpanish(parts.slice(surnameStart).join(' ').toLowerCase()),
  }
}

function tokensOf(value: string): string[] {
  return normalizeText(stripNickname(value)).split(' ').filter(Boolean)
}

function isTokenSubset(shorter: string[], longer: string[]): boolean {
  if (!shorter.length || shorter.length > longer.length) return false
  const set = new Set(longer)
  return shorter.every(t => set.has(t))
}

function latestByPerson(existing: Diputado[]): Diputado[] {
  const byId = new Map<string, Diputado>()
  for (const d of existing) {
    if (!d?.id) continue
    const prev = byId.get(d.id)
    const curMs = new Date(d.periodoMandato?.inicio || 0).getTime()
    const prevMs = new Date(prev?.periodoMandato?.inicio || 0).getTime()
    if (!prev || curMs >= prevMs) {
      byId.set(d.id, d)
    }
  }
  return Array.from(byId.values())
}

function matchExistingDiputado(
  row: DequesetrataRow,
  candidates: Diputado[],
): Diputado | null {
  const rowProv = normalizeCompact(normalizeProvinciaDequesetrata(row.provincia))
  const rowFull = normalizeCompact(row.nombreCompleto)
  const rowClean = normalizeCompact(stripNickname(row.nombreCompleto))
  const rowTokens = tokensOf(row.nombreCompleto)

  const sameProv = candidates.filter(
    c => normalizeCompact(normalizeProvinciaDequesetrata(c.provincia)) === rowProv,
  )

  const tryExact = (pool: Diputado[]) => {
    for (const c of pool) {
      const na = normalizeCompact(`${c.nombre} ${c.apellido}`)
      const an = normalizeCompact(`${c.apellido} ${c.nombre}`)
      if (na === rowFull || an === rowFull || na === rowClean || an === rowClean) {
        return c
      }
    }
    return null
  }

  // 1. Exacto dentro de la misma provincia.
  const exactProv = tryExact(sameProv)
  if (exactProv) return exactProv

  // 2. Tokens contenidos dentro de la misma provincia (cubre segundos nombres omitidos o apodos).
  const tokenMatches = sameProv.filter((c) => {
    const cTokens = tokensOf(`${c.nombre} ${c.apellido}`)
    const cSurnameTokens = tokensOf(c.apellido)
    if (!cSurnameTokens.length || !cSurnameTokens.every(t => rowTokens.includes(t))) {
      return false
    }
    return isTokenSubset(rowTokens, cTokens) || isTokenSubset(cTokens, rowTokens)
  })
  if (tokenMatches.length === 1) return tokenMatches[0]!

  // 3. Exacto en todo el padrón (por si cambió el nombre del distrito).
  const exactGlobal = tryExact(candidates)
  if (exactGlobal) return exactGlobal

  return null
}

function synthesizeFallbackId(
  apellido: string,
  nombre: string,
  provincia: string,
  inicio: string,
): string {
  const base = [apellido, nombre, provincia]
    .map(normalizeCompact)
    .join('|')
    .slice(0, 40) || 'diputado'
  const year = (inicio.match(/\d{4}/) || ['0000'])[0]
  return `HCDN-GEN-${base}-${year}`
}

/**
 * Convierte filas de dequesetrata.org a `Diputado[]`, reutilizando IDs y
 * metadatos (`genero`, `juramentoFecha`, `foto`, `banca`) de `existing`.
 */
export function mapDequesetrataRowsToDiputados(
  rows: DequesetrataRow[],
  existing: Diputado[],
  now = new Date(),
): Diputado[] {
  const candidates = latestByPerson(existing)
  const nowIso = formatISO(now)
  const out: Diputado[] = []

  for (const row of rows) {
    const { inicio, fin } = parseMandatoYears(row.mandato, now)
    const matched = matchExistingDiputado(row, candidates)
    const bloque = row.bloque ? titleCaseSpanish(row.bloque.toLowerCase()) : ''

    if (matched) {
      const mandatoInicio = inicio || matched.periodoMandato?.inicio || null
      const mandatoFin = fin || matched.periodoMandato?.fin || null
      if (!mandatoInicio) continue

      const sameStartYear = Boolean(
        matched.periodoMandato?.inicio
        && matched.periodoMandato.inicio.slice(0, 4) === mandatoInicio.slice(0, 4),
      )
      const sameEndYear = Boolean(
        mandatoFin
        && matched.periodoMandato?.fin
        && matched.periodoMandato.fin.slice(0, 4) === mandatoFin.slice(0, 4),
      )
      const sameMandato = sameStartYear || sameEndYear
      const bloqueCambio = Boolean(
        bloque && normalizeCompact(bloque) !== normalizeCompact(matched.bloque || ''),
      )

      out.push({
        ...matched,
        periodoMandato: {
          inicio: sameMandato ? matched.periodoMandato.inicio : mandatoInicio,
          fin: sameMandato ? (matched.periodoMandato.fin || mandatoFin) : mandatoFin,
        },
        ceseFecha: (sameMandato ? matched.ceseFecha : null) || mandatoFin || matched.ceseFecha || '',
        bloque: bloque || matched.bloque,
        periodoBloque: bloqueCambio
          ? { inicio: nowIso, fin: mandatoFin }
          : (matched.periodoBloque || { inicio: mandatoInicio, fin: mandatoFin }),
        foto: matched.foto || row.foto || null,
      })
      continue
    }

    if (!inicio) continue
    const { nombre, apellido } = splitNombreCompleto(row.nombreCompleto)
    const provincia = normalizeProvinciaDequesetrata(row.provincia)
    const id = synthesizeFallbackId(apellido, nombre, provincia, inicio)

    out.push({
      id,
      nombre,
      apellido,
      genero: '',
      provincia,
      periodoMandato: { inicio, fin },
      juramentoFecha: '',
      ceseFecha: fin || '',
      bloque,
      periodoBloque: { inicio, fin },
      foto: row.foto || null,
    })
  }

  return out
}

async function fetchHtmlPage(page: number): Promise<string> {
  const url = page > 1
    ? `${DEQUESETRATA_DIPUTADOS_URL}?page=${page}`
    : DEQUESETRATA_DIPUTADOS_URL

  const response = await axios.get<string>(url, {
    timeout: 30_000,
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    },
  })
  return String(response.data || '')
}

export async function fetchDiputadosFromDequesetrata(
  existing: Diputado[],
): Promise<Diputado[]> {
  const firstHtml = await fetchHtmlPage(1)
  const rows = [...parseDequesetrataPage(firstHtml)]
  const maxPage = parseDequesetrataMaxPage(firstHtml)

  for (let page = 2; page <= maxPage; page++) {
    const html = await fetchHtmlPage(page)
    const pageRows = parseDequesetrataPage(html)
    if (!pageRows.length) break
    rows.push(...pageRows)
  }

  return mapDequesetrataRowsToDiputados(rows, existing)
}
