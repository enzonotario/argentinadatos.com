import { MESES_EMAE } from '@/actividad/emae/catalogo.js'

export function textoCelda(valor) {
  return String(valor ?? '')
    .replace(/\u00a0/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/\s+/g, ' ')
    .trim()
}

export function claveCelda(valor) {
  return textoCelda(valor)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

export function numeroEmae(valor) {
  if (valor == null || valor === '') return null
  if (typeof valor === 'number' && Number.isFinite(valor)) return valor
  const texto = textoCelda(valor)
  if (!texto) return null
  const clave = texto.toLowerCase()
  if (
    clave === 's' ||
    clave === '///' ||
    clave === '...' ||
    clave === '…' ||
    clave === '-'
  ) {
    return null
  }
  const limpio = texto.replace(/\s/g, '').replace(/\*/g, '').replace(',', '.')
  if (!limpio || limpio === '///') return null
  const numero = Number.parseFloat(limpio)
  return Number.isFinite(numero) ? numero : null
}

export function mesDesdeEtiqueta(valor) {
  const clave = claveCelda(valor)
  if (!clave) return null
  return MESES_EMAE[clave] || null
}

export function anioDesdeEtiqueta(valor) {
  if (typeof valor === 'number' && Number.isFinite(valor)) {
    const anio = Math.round(valor)
    if (Math.abs(valor - anio) < 1e-6 && anio >= 1990 && anio <= 2100) {
      return anio
    }
  }
  const texto = textoCelda(valor)
  const match = texto.match(/(20\d{2}|\d{4})/)
  if (!match) return null
  const anio = Number(match[1])
  return anio >= 1990 && anio <= 2100 ? anio : null
}

export function fechaMensual(anio, mes) {
  return `${anio}-${String(mes).padStart(2, '0')}`
}

export function esFilaPie(valor) {
  const clave = claveCelda(valor)
  return (
    clave.startsWith('fuente') ||
    clave.startsWith('nota') ||
    clave.startsWith('el servicio domestico') ||
    /^\(\d+\)/.test(textoCelda(valor))
  )
}
