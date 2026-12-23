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
 * Accent-insensitive, case-insensitive label key. Drops parenthetical notes
 * such as "(8:00 hs)".
 * @param {string} valor
 * @returns {string}
 */
export function claveEtiqueta(valor) {
  return normalizarTexto(valor)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9+]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Parse AIC numbers. The site uses "." as decimal separator; "," is accepted.
 * Units (msnm, m³/s) are ignored.
 * @param {string} valor
 * @returns {number|null}
 */
export function parsearNumero(valor) {
  const texto = normalizarTexto(valor)
  if (!texto) return null

  const match = texto.match(/-?\d+(?:[.,]\d+)?/)
  if (!match) return null

  let crudo = match[0]
  if (crudo.includes(',') && crudo.includes('.')) {
    const ultimoComa = crudo.lastIndexOf(',')
    const ultimoPunto = crudo.lastIndexOf('.')
    if (ultimoComa > ultimoPunto) {
      crudo = crudo.replace(/\./g, '').replace(',', '.')
    } else {
      crudo = crudo.replace(/,/g, '')
    }
  } else if (crudo.includes(',')) {
    crudo = crudo.replace(',', '.')
  }

  const numero = Number(crudo)
  return Number.isFinite(numero) ? numero : null
}

/**
 * @param {string} nombre
 * @returns {string}
 */
export function slugEmbalse(nombre) {
  return claveEtiqueta(nombre).replace(/\s+/g, '-').replace(/\+/g, '')
}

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
  octubre: 10,
  noviembre: 11,
  diciembre: 12,
}

/**
 * @param {string} texto dd/mm/yyyy
 * @returns {string|null} YYYY-MM-DD
 */
export function fechaDesdeDma(texto) {
  const match = normalizarTexto(texto).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (!match) return null
  const dia = match[1].padStart(2, '0')
  const mes = match[2].padStart(2, '0')
  return `${match[3]}-${mes}-${dia}`
}

/**
 * @param {string} texto e.g. "miércoles, 23 de diciembre de 2026"
 * @returns {string|null} YYYY-MM-DD
 */
export function fechaDesdeTextoLargo(texto) {
  const clave = claveEtiqueta(texto)
  const match = clave.match(/(\d{1,2}) de ([a-z]+) de (\d{4})/)
  if (!match) return null
  const mes = MESES[match[2]]
  if (!mes) return null
  return `${match[3]}-${String(mes).padStart(2, '0')}-${match[1].padStart(2, '0')}`
}

/**
 * @param {Date} [ahora]
 * @returns {string} HH:mm in Argentina
 */
export function horaArgentina(ahora = new Date()) {
  const partes = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Argentina/Buenos_Aires',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(ahora)

  const obtener = tipo => partes.find(parte => parte.type === tipo)?.value
  return `${obtener('hour')}:${obtener('minute')}`
}
