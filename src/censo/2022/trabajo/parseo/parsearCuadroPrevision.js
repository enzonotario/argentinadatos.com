import { claveCelda } from '@/censo/2022/poblacion/parseo/valores.js'
import {
  leerEnteros,
  leerHojaDatos,
  parsearFilasDepartamento,
  parsearFilasNacionales,
} from '@/censo/2022/trabajo/parseo/hojas.js'

function mapaColumnas(filas) {
  const filaSiNo = filas.find(
    fila =>
      (fila || []).some(celda => claveCelda(celda) === 'si') &&
      (fila || []).some(celda => claveCelda(celda) === 'no'),
  )
  const filaTotal = filas.find(
    fila =>
      (fila || []).some(celda => claveCelda(celda) === 'total') &&
      (fila || []).some(celda => claveCelda(celda).includes('solo jubilacion')),
  )
  if (!filaSiNo || !filaTotal) {
    throw new Error('Pension table is missing the Sí/No headers')
  }

  const perciben = filaTotal.findIndex(celda => claveCelda(celda) === 'total')
  const noPerciben = filaSiNo.findIndex(celda => claveCelda(celda) === 'no')
  const encabezado = filas.find(fila =>
    (fila || []).some(celda => claveCelda(celda).startsWith('poblacion total')),
  )
  const base = encabezado
    ? encabezado.findIndex(celda =>
        claveCelda(celda).startsWith('poblacion total'),
      )
    : 2

  if (perciben < 0 || noPerciben < 0 || base < 0) {
    throw new Error('Pension table is missing required columns')
  }

  return { base, perciben, noPerciben }
}

function leerPrevision(columnas) {
  return fila => {
    const valores = leerEnteros(fila, [
      columnas.base,
      columnas.perciben,
      columnas.noPerciben,
    ])
    if (!valores) return null
    const [base, perciben, noPerciben] = valores
    return {
      prevision: { base, perciben, noPerciben },
    }
  }
}

export function parsearHojaPrevision(filas) {
  const columnas = mapaColumnas(filas)
  return parsearFilasDepartamento(filas, leerPrevision(columnas), 'Pension')
}

export function parsearHojaPrevisionNacional(filas) {
  const columnas = mapaColumnas(filas)
  return parsearFilasNacionales(filas, leerPrevision(columnas), 'Pension')
}

export function parsearLibroPrevision(buffer) {
  return parsearHojaPrevision(leerHojaDatos(buffer, 'Pension'))
}

export function parsearLibroPrevisionNacional(buffer) {
  return parsearHojaPrevisionNacional(leerHojaDatos(buffer, 'Pension'))
}
