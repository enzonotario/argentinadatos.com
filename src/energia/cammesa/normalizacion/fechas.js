import { formatearFechaArgentina } from '@/utils/fechas.js'

/**
 * @param {string} fecha YYYY-MM-DD
 * @param {number} dias
 * @returns {string}
 */
export function sumarDias(fecha, dias) {
  const [anio, mes, dia] = fecha.split('-').map(Number)
  const utc = Date.UTC(anio, mes - 1, dia + dias)
  return new Date(utc).toISOString().slice(0, 10)
}

/**
 * Inclusive YYYY-MM-DD range.
 * @param {string} desde
 * @param {string} hasta
 * @returns {string[]}
 */
export function listarFechas(desde, hasta) {
  if (desde > hasta) return []
  const fechas = []
  let actual = desde
  while (actual <= hasta) {
    fechas.push(actual)
    actual = sumarDias(actual, 1)
  }
  return fechas
}

/**
 * @param {Date} [ahora]
 * @returns {string}
 */
export function hoyArgentina(ahora = new Date()) {
  return formatearFechaArgentina(ahora)
}

/**
 * CAMMESA timestamps already carry the Argentina offset (-0300).
 * @param {string} timestamp
 * @returns {string|null} YYYY-MM-DD
 */
export function fechaDeTimestamp(timestamp) {
  const texto = String(timestamp || '')
  if (/^\d{4}-\d{2}-\d{2}/.test(texto)) return texto.slice(0, 10)
  return null
}

/**
 * @param {string} timestamp
 * @returns {string|null} HH:mm
 */
export function horaDeTimestamp(timestamp) {
  const texto = String(timestamp || '')
  const match = texto.match(/T(\d{2}):(\d{2})/)
  if (!match) return null
  return `${match[1]}:${match[2]}`
}

/**
 * Keep canonical 5-minute stamps; CAMMESA also emits off-grid extras.
 * @param {string} timestamp
 * @returns {boolean}
 */
export function esMuestraCincoMinutos(timestamp) {
  const texto = String(timestamp || '')
  const match = texto.match(/T(\d{2}):(\d{2}):(\d{2})/)
  if (!match) return false
  const minutos = Number(match[2])
  const segundos = Number(match[3])
  return segundos === 0 && minutos % 5 === 0
}
