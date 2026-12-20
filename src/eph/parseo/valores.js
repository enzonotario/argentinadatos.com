import { normalizarNombre } from '@/geo/normalizacion/nombres.js'
import { limpiarNombreCuadro } from '@/eph/normalizacion/areas.js'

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

export function claveNombreCuadro(valor) {
  return normalizarNombre(limpiarNombreCuadro(valor))
}

export function esNoDisponible(valor) {
  if (valor == null || valor === '') return true
  const texto = textoCelda(valor)
  return (
    !texto ||
    texto === '///' ||
    texto === '-' ||
    texto === '.' ||
    texto === '*' ||
    texto === '…' ||
    texto === '...'
  )
}

export function tasaCuadro(valor) {
  if (esNoDisponible(valor)) return null
  if (typeof valor === 'number' && Number.isFinite(valor)) {
    return Math.round(valor * 10) / 10
  }

  const limpio = textoCelda(valor)
    .replace(/\(\d+\)/g, '')
    .replace(/\*/g, '')
    .replace(/\s/g, '')
    .replace(',', '.')
  if (!limpio || esNoDisponible(limpio)) return null
  const numero = Number.parseFloat(limpio)
  return Number.isFinite(numero) ? Math.round(numero * 10) / 10 : null
}

export function periodoPobrezaDesdeTexto(texto) {
  const clave = claveCelda(texto)
  const match = clave.match(/(\d)\s*(?:er|do)?\s*semestre\s+(\d{4})/)
  if (!match) return null
  const semestre = Number(match[1])
  const anio = Number(match[2])
  if ((semestre !== 1 && semestre !== 2) || !Number.isInteger(anio)) return null
  return { anio, semestre, periodo: `${anio}-S${semestre}` }
}

export function anioDesdeTexto(texto) {
  const match = claveCelda(texto).match(/ano\s+(\d{4})/)
  return match ? Number(match[1]) : null
}

export function trimestreDesdeTexto(texto) {
  const clave = claveCelda(texto)
  if (!clave || clave.length > 8) return null
  const match = clave.match(/^([1-4])(?:\s|$)/)
  if (!match) return null
  return Number(match[1])
}

export function esFilaIgnorada(nombre) {
  const crudo = textoCelda(nombre)
  if (!crudo) return true
  if (/^\(\d+\)/.test(crudo)) return true

  const clave = claveNombreCuadro(nombre)
  if (!clave) return true
  if (clave === 'regiones') return true
  if (clave.startsWith('aglomerados del interior')) return true
  if (clave.startsWith('total aglomerados de')) return true
  if (clave.startsWith('fuente')) return true
  if (clave.startsWith('nota')) return true
  if (clave.startsWith('los resultados')) return true
  if (clave.startsWith('la auditoria')) return true
  if (/^\d/.test(clave)) return true
  return false
}
