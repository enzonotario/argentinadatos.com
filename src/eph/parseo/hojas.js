import * as XLSX from 'xlsx'
import { claveCelda, textoCelda } from '@/eph/parseo/valores.js'

export function leerLibroEph(buffer) {
  return XLSX.read(buffer, { type: 'buffer' })
}

export function hojaPorNombre(libro, esperado) {
  const clave = claveCelda(esperado)
  const nombre = libro.SheetNames.find(item => claveCelda(item) === clave)
  if (!nombre) {
    throw new Error(`Missing sheet ${esperado}`)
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

export function filaContiene(fila, fragmento) {
  const clave = claveCelda(fragmento)
  return (fila || []).some(celda => claveCelda(celda).includes(clave))
}

export function tituloHoja(filas) {
  return textoCelda(filas[0]?.[0] || filas[1]?.[0] || '')
}
