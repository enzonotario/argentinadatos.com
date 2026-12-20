import * as XLSX from 'xlsx'
import { claveCelda, textoCelda } from '@/consumo/parseo/valores.js'

export function leerLibroConsumo(buffer) {
  return XLSX.read(buffer, { type: 'buffer', cellDates: false })
}

export function hojaCuadro(libro, numero) {
  const nombre = libro.SheetNames.find(item => {
    const match = claveCelda(item).match(/cuadro\s*(\d+)/)
    return match && Number(match[1]) === numero
  })
  if (!nombre) {
    throw new Error(`Missing sheet Cuadro ${numero}`)
  }
  return {
    hoja: nombre,
    filas: XLSX.utils.sheet_to_json(libro.Sheets[nombre], {
      header: 1,
      raw: true,
      defval: null,
    }),
  }
}

export function encontrarFila(filas, predicado, etiqueta) {
  const indice = filas.findIndex(fila => predicado(fila || []))
  if (indice < 0) {
    throw new Error(`Missing ${etiqueta}`)
  }
  return indice
}

export function filaTiene(fila, fragmento) {
  const clave = claveCelda(fragmento)
  return (fila || []).some(celda => claveCelda(celda).includes(clave))
}

export function indiceColumna(fila, encabezados) {
  return (fila || []).findIndex(celda =>
    encabezados.some(item => claveCelda(celda) === claveCelda(item)),
  )
}

export function tituloHoja(filas) {
  return textoCelda(filas[0]?.[0] || filas[1]?.[0] || '')
}
