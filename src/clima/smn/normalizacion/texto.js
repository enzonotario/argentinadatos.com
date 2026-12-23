const MESES = {
  enero: 1,
  febrero: 2,
  marzo: 3,
  abril: 4,
  mayo: 5,
  junio: 6,
  julio: 7,
  agosto: 8,
  septiembre: 9,
  setiembre: 9,
  octubre: 10,
  noviembre: 11,
  diciembre: 12,
}

const MESES_CORTOS = {
  ene: 1,
  feb: 2,
  mar: 3,
  abr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  ago: 8,
  sep: 9,
  set: 9,
  oct: 10,
  nov: 11,
  dic: 12,
}

/**
 * Decode an SMN text payload. Current weather and the station list are latin1;
 * the 5-day forecast is UTF-8. Prefer UTF-8 when the bytes are valid.
 * @param {Buffer|Uint8Array|string} buffer
 * @returns {string}
 */
export function decodificarSmn(buffer) {
  if (typeof buffer === 'string') return buffer
  const datos = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer)
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(datos)
  } catch {
    return datos.toString('latin1')
  }
}

/**
 * @param {string} valor
 * @returns {string}
 */
export function normalizarTexto(valor) {
  return String(valor || '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Accent-insensitive station key. Drops AERO so Azul, AZUL AERO and AZUL_AERO
 * collapse to the same token. Keeps OBSERVATORIO so Córdoba and Córdoba
 * Observatorio stay distinct.
 * @param {string} valor
 * @returns {string}
 */
export function claveEstacion(valor) {
  return normalizarTexto(valor)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[_./()]+/g, ' ')
    .replace(/\baero(puerto)?\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * @param {string} nombre
 * @returns {string}
 */
export function slugEstacion(nombre) {
  return claveEstacion(nombre).replace(/\s+/g, '-')
}

/**
 * @param {string} valor
 * @returns {number|null}
 */
export function parsearNumero(valor) {
  const texto = normalizarTexto(valor).replace(/\/+$/, '').trim()
  if (!texto) return null
  const match = texto.match(/-?\d+(?:[.,]\d+)?/)
  if (!match) return null
  const numero = Number(match[0].replace(',', '.'))
  return Number.isFinite(numero) ? numero : null
}

/**
 * "23-diciembre-2026" → "2026-12-23"
 * @param {string} texto
 * @returns {string|null}
 */
export function fechaDesdeTextoEspanol(texto) {
  const clave = normalizarTexto(texto)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
  const match = clave.match(/^(\d{1,2})-([a-z]+)-(\d{4})$/)
  if (!match) return null
  const mes = MESES[match[2]]
  if (!mes) return null
  return `${match[3]}-${String(mes).padStart(2, '0')}-${match[1].padStart(2, '0')}`
}

/**
 * "22122026" → "2026-12-22"
 * @param {string} texto
 * @returns {string|null}
 */
export function fechaDesdeDdmmyyyy(texto) {
  const match = String(texto || '')
    .trim()
    .match(/^(\d{2})(\d{2})(\d{4})$/)
  if (!match) return null
  return `${match[3]}-${match[2]}-${match[1]}`
}

/**
 * "23/DIC/2026" → "2026-12-23"
 * @param {string} texto
 * @returns {string|null}
 */
export function fechaDesdePronostico(texto) {
  const match = normalizarTexto(texto)
    .toUpperCase()
    .match(/^(\d{1,2})\/([A-Z]{3})\/(\d{4})$/)
  if (!match) return null
  const mes = MESES_CORTOS[match[2].toLowerCase()]
  if (!mes) return null
  return `${match[3]}-${String(mes).padStart(2, '0')}-${match[1].padStart(2, '0')}`
}

/**
 * @param {number|string} grados
 * @param {number|string} minutos
 * @returns {number|null}
 */
export function coordenadaDecimal(grados, minutos) {
  const g = Number(grados)
  const m = Number(minutos)
  if (!Number.isFinite(g) || !Number.isFinite(m)) return null
  const signo = g < 0 || Object.is(g, -0) ? -1 : 1
  const valor = signo * (Math.abs(g) + Math.abs(m) / 60)
  return Math.round(valor * 1e4) / 1e4
}
