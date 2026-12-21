import { normalizarNombre } from '@/geo/normalizacion/nombres.js'
import { MESES } from '@/turismo/catalogo.js'

export function textoCelda(valor) {
  return String(valor ?? '')
    .replace(/\u00a0/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/\s+/g, ' ')
    .trim()
}

export function claveCelda(valor) {
  return normalizarNombre(textoCelda(valor).replace(/\*+$/g, ''))
}

export function slugTurismo(texto) {
  return claveCelda(texto).replace(/\s+/g, '-')
}

export function numeroTurismo(valor) {
  if (valor == null || valor === '') return null
  if (typeof valor === 'number' && Number.isFinite(valor)) return valor
  const texto = textoCelda(valor)
  if (!texto) return null
  const clave = texto.toLowerCase()
  if (clave === 's' || clave === '///' || clave === '...' || clave === '…') {
    return null
  }
  if (/^-+$/.test(clave.replace(/\s/g, ''))) return 0
  const limpio = texto
    .replace(/\s/g, '')
    .replace(/\*/g, '')
    .replace(/\((\d+)\)/g, '')
    .replace(',', '.')
  if (!limpio || limpio.toLowerCase() === 's' || limpio === '///') return null
  if (/^-+$/.test(limpio)) return 0
  const numero = Number.parseFloat(limpio)
  return Number.isFinite(numero) ? numero : null
}

export function enteroTurismo(valor) {
  const numero = numeroTurismo(valor)
  if (numero == null) return null
  return Math.round(numero)
}

export function redondear(valor, decimales = 2) {
  if (valor == null || !Number.isFinite(valor)) return null
  const factor = 10 ** decimales
  return Math.round((valor + Number.EPSILON) * factor) / factor
}

export function milesAUnidades(valor) {
  const numero = numeroTurismo(valor)
  if (numero == null) return null
  return Math.round(numero * 1000)
}

export function mesDesdeEtiqueta(valor) {
  const clave = claveCelda(valor)
  if (!clave) return null
  const mes = MESES[clave]
  if (!mes) return null
  return {
    mes,
    provisorio: /\*/.test(textoCelda(valor)),
  }
}

export function anioDesdeEtiqueta(valor) {
  if (typeof valor === 'number' && Number.isFinite(valor)) {
    const anio = Math.round(valor)
    if (Math.abs(valor - anio) < 1e-6 && anio >= 1990 && anio <= 2100) {
      return anio
    }
  }
  const texto = textoCelda(valor)
  const match = texto.match(/(?:año\s*)?(20\d{2}|\d{4})/i)
  if (!match) return null
  const anio = Number(match[1])
  return anio >= 1990 && anio <= 2100 ? anio : null
}

export function fechaMensual(anio, mes) {
  return `${anio}-${String(mes).padStart(2, '0')}`
}

export function fechaDesdeCelda(valor) {
  if (valor instanceof Date && !Number.isNaN(valor.getTime())) {
    const utc = Date.UTC(
      valor.getUTCFullYear(),
      valor.getUTCMonth(),
      valor.getUTCDate(),
      valor.getUTCHours(),
    )
    const fecha = new Date(utc + 12 * 3600000)
    return fechaMensual(fecha.getUTCFullYear(), fecha.getUTCMonth() + 1)
  }
  if (typeof valor === 'number' && valor > 20000 && valor < 80000) {
    const epoch = Date.UTC(1899, 11, 30) + Math.round(valor) * 86400000
    const fecha = new Date(epoch)
    return fechaMensual(fecha.getUTCFullYear(), fecha.getUTCMonth() + 1)
  }
  const texto = textoCelda(valor)
  const iso = texto.match(/^(20\d{2})-(\d{2})/)
  if (iso) return `${iso[1]}-${iso[2]}`
  return null
}

export function esFilaPie(valor) {
  const clave = claveCelda(valor)
  return (
    clave.startsWith('fuente') ||
    clave.startsWith('nota') ||
    clave.startsWith('para el periodo') ||
    clave.startsWith('los resultados') ||
    clave.startsWith('dato provisorio') ||
    /^\(\d+\)/.test(textoCelda(valor))
  )
}
