import { normalizarNombre } from '@/geo/normalizacion/nombres.js'

export function textoCelda(valor) {
  return String(valor ?? '')
    .replace(/\u00a0/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/\s+/g, ' ')
    .trim()
}

export function claveCelda(valor) {
  return normalizarNombre(textoCelda(valor))
}

export function anioDesdeEncabezado(valor) {
  if (typeof valor === 'number' && Number.isFinite(valor)) {
    const anio = Math.round(valor)
    if (Math.abs(valor - anio) < 1e-6 && anio >= 1990 && anio <= 2100) {
      return { anio, provisorio: false }
    }
    return null
  }
  const texto = textoCelda(valor)
  const match = texto.match(/^(\d{4})(\*)?$/)
  if (!match) return null
  return { anio: Number(match[1]), provisorio: Boolean(match[2]) }
}

export function millonesOpex(valor) {
  if (valor == null || valor === '') return null
  if (typeof valor === 'number' && Number.isFinite(valor)) return valor
  const texto = textoCelda(valor)
  if (!texto) return null
  const clave = texto.toLowerCase()
  if (clave === 's') return null
  if (/^-+$/.test(clave.replace(/\s/g, ''))) return 0
  const limpio = texto.replace(/\s/g, '').replace(',', '.')
  if (!limpio || limpio.toLowerCase() === 's') return null
  if (/^-+$/.test(limpio)) return 0
  const numero = Number.parseFloat(limpio)
  return Number.isFinite(numero) ? numero : null
}

export function usdDesdeMillones(millones) {
  if (millones == null) return null
  return Math.round((millones * 1_000_000 + Number.EPSILON) * 100) / 100
}

export function esHojaBloqueAnual(nombre) {
  return /^\d{4}-\d{4}$/.test(String(nombre || '').trim())
}
