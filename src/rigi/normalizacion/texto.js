/**
 * @param {unknown} valor
 * @returns {string}
 */
export function recortar(valor) {
  return String(valor ?? '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * @param {unknown} valor
 * @returns {string}
 */
export function slugNombre(valor) {
  return recortar(valor)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * @param {unknown} valor
 * @returns {string}
 */
export function claveNormalizada(valor) {
  return recortar(valor).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

/**
 * @param {unknown} valor
 * @returns {number|null}
 */
export function parsearNumero(valor) {
  const texto = recortar(valor)
  if (!texto) return null

  let crudo = texto.replace(/[^\d,.-]/g, '')
  if (!crudo || crudo === '-' || crudo === '.' || crudo === ',') return null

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
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export function compararEs(a, b) {
  return a.localeCompare(b, 'es', { sensitivity: 'base' })
}
