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

export function esNoDisponible(valor) {
  if (valor == null || valor === '') return true
  const texto = textoCelda(valor).toLowerCase()
  return (
    !texto ||
    texto === 's' ||
    texto === '///' ||
    texto === '-' ||
    texto === '.' ||
    texto === '*' ||
    texto === '…' ||
    texto === '...'
  )
}

export function numeroCuadro(valor) {
  if (esNoDisponible(valor)) return null
  if (typeof valor === 'number' && Number.isFinite(valor)) return valor
  const limpio = textoCelda(valor)
    .replace(/\s/g, '')
    .replace(/\./g, '')
    .replace(',', '.')
  if (!limpio || esNoDisponible(limpio)) return null
  const numero = Number.parseFloat(limpio)
  return Number.isFinite(numero) ? numero : null
}

export function enteroCuadro(valor) {
  const numero = numeroCuadro(valor)
  return numero == null ? null : Math.round(numero)
}

export function milesDesdeMillones(valor) {
  const numero = numeroCuadro(valor)
  return numero == null ? null : Math.round(numero * 1000)
}

export function fechaDesdeCelda(valor) {
  if (valor instanceof Date && !Number.isNaN(valor.getTime())) {
    const anio = valor.getUTCFullYear()
    const mes = String(valor.getUTCMonth() + 1).padStart(2, '0')
    return `${anio}-${mes}-01`
  }

  if (typeof valor === 'number' && Number.isFinite(valor) && valor > 20000) {
    const utc = Date.UTC(1899, 11, 30) + Math.round(valor) * 86400000
    const fecha = new Date(utc)
    const anio = fecha.getUTCFullYear()
    const mes = String(fecha.getUTCMonth() + 1).padStart(2, '0')
    return `${anio}-${mes}-01`
  }

  const texto = textoCelda(valor)
  const iso = texto.match(/^(\d{4})-(\d{2})(?:-\d{2})?$/)
  if (iso) return `${iso[1]}-${iso[2]}-01`

  return null
}

export function coincideEncabezado(valor, encabezados) {
  const clave = claveCelda(valor)
  if (!clave) return false
  return encabezados.some(item => claveCelda(item) === clave)
}
