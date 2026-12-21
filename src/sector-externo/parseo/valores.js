import { normalizarNombre } from '@/geo/normalizacion/nombres.js'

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

export function numeroCuentas(valor) {
  if (valor == null || valor === '') return null
  if (typeof valor === 'number' && Number.isFinite(valor)) return valor
  const texto = textoCelda(valor)
  if (!texto) return null
  const clave = texto.toLowerCase()
  if (clave === 's' || clave === '///' || clave === '...' || clave === '…') {
    return null
  }
  if (/^-+$/.test(clave.replace(/\s/g, ''))) return 0
  const limpio = texto.replace(/\s/g, '').replace(/\*/g, '').replace(',', '.')
  if (!limpio || limpio.toLowerCase() === 's' || limpio === '///') return null
  if (/^-+$/.test(limpio)) return 0
  const numero = Number.parseFloat(limpio)
  return Number.isFinite(numero) ? numero : null
}

export function redondearMillones(valor, decimales = 3) {
  if (valor == null || !Number.isFinite(valor)) return null
  const factor = 10 ** decimales
  return Math.round((valor + Number.EPSILON) * factor) / factor
}

export function periodoDesdeEncabezado(valor, { anualComoQ4 = false } = {}) {
  if (typeof valor === 'number' && Number.isFinite(valor)) {
    const anio = Math.round(valor)
    if (
      anualComoQ4 &&
      Math.abs(valor - anio) < 1e-6 &&
      anio >= 1990 &&
      anio <= 2100
    ) {
      return {
        fecha: `${anio}-Q4`,
        anio,
        trimestre: 4,
        provisorio: false,
        anual: true,
      }
    }
    return null
  }
  const texto = textoCelda(valor)
  if (!texto || /^total$/i.test(texto)) return null
  const trimestre = texto.match(/^(\d{4})\s*T\s*([1-4])(\*)?$/i)
  if (trimestre) {
    const anio = Number(trimestre[1])
    const q = Number(trimestre[2])
    return {
      fecha: `${anio}-Q${q}`,
      anio,
      trimestre: q,
      provisorio: Boolean(trimestre[3]),
      anual: false,
    }
  }
  if (anualComoQ4) {
    const anioSolo = texto.match(/^(\d{4})(\*)?$/)
    if (anioSolo) {
      const anio = Number(anioSolo[1])
      return {
        fecha: `${anio}-Q4`,
        anio,
        trimestre: 4,
        provisorio: Boolean(anioSolo[2]),
        anual: true,
      }
    }
  }
  return null
}

export function esFilaPie(valor) {
  const clave = claveCelda(valor)
  return (
    clave.startsWith('fuente') ||
    clave.startsWith('nota') ||
    clave.startsWith('cuadro')
  )
}
