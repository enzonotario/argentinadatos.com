import * as XLSX from 'xlsx'
import { parsearEnteroCenso } from '@/censo/2022/educacion/parseo/parsearCuadroEducacion.js'
import { normalizarNombre } from '@/geo/normalizacion/nombres.js'

const HOJAS_IGNORADAS = new Set(['caratula', 'indice'])

export { parsearEnteroCenso }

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

export function leerHojasCuadro(buffer) {
  const libro = XLSX.read(buffer, { type: 'buffer' })
  const hojas = []

  for (const nombre of libro.SheetNames) {
    if (HOJAS_IGNORADAS.has(claveCelda(nombre))) continue
    if (claveCelda(nombre).includes('bis')) continue

    hojas.push({
      hoja: nombre,
      filas: XLSX.utils.sheet_to_json(libro.Sheets[nombre], {
        header: 1,
        raw: true,
        defval: null,
      }),
    })
  }

  return hojas
}

export function tituloHoja(filas) {
  return textoCelda(filas[1]?.[0] || filas[0]?.[0] || '')
}

export function nombreDepartamentoDesdeTitulo(titulo) {
  const texto = textoCelda(titulo)
  const comuna = texto.match(/(?:^|[,\s])(Comuna\s+\d+)\s*\./i)
  if (comuna) return comuna[1]

  const depto = texto.match(
    /,\s*(?:partido|departamento)\s+(.+?)\s*\.\s+Total de hogares/i,
  )
  return depto ? depto[1].trim() : null
}

export function filaTotal(filas) {
  const fila = filas.find(item => claveCelda(item?.[0]) === 'total')
  if (!fila) throw new Error('Household table is missing the Total row')
  return fila
}

export function indicadoresVacios() {
  return {
    'agua-red': 0,
    cloacas: 0,
    'gas-red': 0,
    internet: 0,
    computadora: 0,
  }
}
