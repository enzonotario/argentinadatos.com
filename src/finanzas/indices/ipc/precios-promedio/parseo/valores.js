import { normalizarNombre } from '@/geo/normalizacion/nombres.js'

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
    texto === '///' ||
    texto === '-' ||
    texto === '.' ||
    texto === '*' ||
    texto === '…' ||
    texto === '...' ||
    texto === 's'
  )
}

export function precioCuadro(valor) {
  if (esNoDisponible(valor)) return null
  if (typeof valor === 'number' && Number.isFinite(valor)) {
    return Math.round(valor * 100) / 100
  }
  const limpio = textoCelda(valor).replace(/\s/g, '').replace(',', '.')
  if (!limpio || esNoDisponible(limpio)) return null
  const numero = Number.parseFloat(limpio)
  return Number.isFinite(numero) ? Math.round(numero * 100) / 100 : null
}

export function anioDesdeEncabezado(valor) {
  const match = textoCelda(valor).match(/(\d{4})/)
  return match ? Number(match[1]) : null
}

export function mesDesdeEncabezado(valor) {
  const clave = claveCelda(valor)
  return MESES[clave] || null
}

export function periodoMensual(anio, mes) {
  if (
    !Number.isInteger(anio) ||
    !Number.isInteger(mes) ||
    mes < 1 ||
    mes > 12
  ) {
    return null
  }
  return `${anio}-${String(mes).padStart(2, '0')}`
}
