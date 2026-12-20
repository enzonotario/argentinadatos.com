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
  const texto = textoCelda(valor)
  return !texto || texto === '///' || texto === '-' || texto === '.'
}

export function parsearEnteroOpcional(valor) {
  if (valor == null || valor === '') return null
  if (typeof valor === 'number' && Number.isFinite(valor)) {
    return Math.round(valor)
  }
  if (esNoDisponible(valor)) return null

  const n = Number.parseInt(
    textoCelda(valor).replace(/\./g, '').replace(/\s/g, ''),
    10,
  )
  return Number.isFinite(n) ? n : null
}

export function parsearEnteroCero(valor) {
  const n = parsearEnteroOpcional(valor)
  return n == null ? 0 : n
}

export function parsearDecimalOpcional(valor) {
  if (valor == null || valor === '') return null
  if (typeof valor === 'number' && Number.isFinite(valor)) return valor
  if (esNoDisponible(valor)) return null

  const limpio = textoCelda(valor)
    .replace(/\(\d+\)/g, '')
    .replace(/\s/g, '')
    .replace(',', '.')
  const n = Number.parseFloat(limpio)
  return Number.isFinite(n) ? n : null
}

export function codigoCincoDigitos(valor) {
  if (valor == null || valor === '') return null
  const texto =
    typeof valor === 'number' && Number.isFinite(valor)
      ? String(Math.round(valor))
      : textoCelda(valor)
  if (!/^\d{1,5}$/.test(texto)) return null
  if (texto.length <= 2) return null
  return texto.padStart(5, '0')
}

export function codigoJurisdiccion(valor) {
  if (valor == null || valor === '') return null
  const texto =
    typeof valor === 'number' && Number.isFinite(valor)
      ? String(Math.round(valor))
      : textoCelda(valor)
  if (!/^\d{1,2}$/.test(texto)) return null
  return texto.padStart(2, '0')
}

export function tituloHoja(filas) {
  return textoCelda(filas[1]?.[0] || filas[0]?.[0] || '')
}

export function nombreDepartamentoDesdeTitulo(titulo) {
  const texto = textoCelda(titulo)
  const comuna = texto.match(/(?:^|[,\s])(Comuna\s+\d+)\s*\./i)
  if (comuna) return comuna[1]

  const depto = texto.match(/,\s*(?:partido|departamento)\s+(.+?)\.\s+Total/i)
  return depto ? depto[1].trim() : null
}
