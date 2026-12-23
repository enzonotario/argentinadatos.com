import { PROVINCIAS } from '@/clima/smn/catalogo.js'
import {
  coordenadaDecimal,
  decodificarSmn,
  parsearNumero,
} from '@/clima/smn/normalizacion/texto.js'

const NOMBRE_ANCHO = 31

function provinciaLinda(valor) {
  const crudo = String(valor || '').trim()
  if (!crudo) return null
  const clave = crudo.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase()
  return PROVINCIAS[clave] || crudo
}

/**
 * Join wrapped catalog names. Long names overflow the 31-character name field
 * onto the next line, which has no coordinates.
 * @param {string} texto
 * @returns {Array<{ nombre: string, linea: string }>}
 */
export function unirLineasEstaciones(texto) {
  const lineas = String(texto || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')

  const unidas = []
  for (let i = 0; i < lineas.length; i++) {
    const linea = lineas[i]
    if (!linea.trim()) continue
    if (/^NOMBRE\b/i.test(linea) || /\[gr\]/.test(linea)) continue

    const resto = linea.slice(NOMBRE_ANCHO).trim()
    if (!resto) continue

    let nombre = linea.slice(0, NOMBRE_ANCHO).trimEnd()
    const siguiente = lineas[i + 1]
    if (
      siguiente &&
      siguiente.trim() &&
      !siguiente.slice(NOMBRE_ANCHO).trim()
    ) {
      nombre += siguiente.slice(0, NOMBRE_ANCHO).trim()
      i += 1
    }
    unidas.push({
      nombre: nombre.trim(),
      linea,
    })
  }
  return unidas
}

/**
 * @param {{ nombre: string, linea: string }|string} entrada
 */
export function parsearLineaEstacion(entrada) {
  const linea = typeof entrada === 'string' ? entrada : entrada.linea
  const nombre =
    typeof entrada === 'string'
      ? linea.slice(0, NOMBRE_ANCHO).trim()
      : entrada.nombre
  if (!nombre) return null

  const provincia = provinciaLinda(linea.slice(31, 68))
  const latGr = parsearNumero(linea.slice(68, 76))
  const latMin = parsearNumero(linea.slice(76, 86))
  const lonGr = parsearNumero(linea.slice(86, 94))
  const lonMin = parsearNumero(linea.slice(94, 102))
  const altitud = parsearNumero(linea.slice(102, 110))
  const cola = linea.slice(110).trim().split(/\s+/).filter(Boolean)
  const numero = cola[0] && /^\d+$/.test(cola[0]) ? Number(cola[0]) : null
  const oaci = cola.find(token => /^[A-Z]{4}$/.test(token)) || null

  return {
    estacion: nombre,
    provincia,
    lat: coordenadaDecimal(latGr, latMin),
    lon: coordenadaDecimal(lonGr, lonMin),
    altitud,
    numero,
    oaci,
  }
}

/**
 * @param {Buffer|string} entrada
 */
export function parsearEstaciones(entrada) {
  const texto = decodificarSmn(entrada)
  const filas = []
  for (const entrada of unirLineasEstaciones(texto)) {
    const fila = parsearLineaEstacion(entrada)
    if (fila) filas.push(fila)
  }
  return filas
}
