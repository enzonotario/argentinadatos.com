import { claveCelda } from '@/censo/2022/poblacion/parseo/valores.js'
import {
  leerEnteros,
  leerHojaDatos,
  parsearFilasDepartamento,
  parsearFilasNacionales,
} from '@/censo/2022/trabajo/parseo/hojas.js'

function mapaColumnas(filas) {
  const filaCondicion = filas.find(fila =>
    (fila || []).some(celda => claveCelda(celda) === 'ocupada'),
  )
  if (!filaCondicion) {
    throw new Error('Activity table is missing the Ocupada column')
  }

  const ocupados = filaCondicion.findIndex(
    celda => claveCelda(celda) === 'ocupada',
  )
  const desocupados = filaCondicion.findIndex(
    celda => claveCelda(celda) === 'desocupada',
  )
  const encabezado = filas.find(fila =>
    (fila || []).some(celda =>
      claveCelda(celda).startsWith('poblacion de 14 anos'),
    ),
  )
  const base = encabezado
    ? encabezado.findIndex(celda =>
        claveCelda(celda).startsWith('poblacion de 14 anos'),
      )
    : 2
  const inactivosFila = filas.find(fila =>
    (fila || []).some(celda =>
      claveCelda(celda).includes('no economicamente activa'),
    ),
  )
  const inactivos = inactivosFila
    ? inactivosFila.findIndex(celda =>
        claveCelda(celda).includes('no economicamente activa'),
      )
    : 6

  if (ocupados < 0 || desocupados < 0 || base < 0 || inactivos < 0) {
    throw new Error('Activity table is missing required columns')
  }

  return { base, ocupados, desocupados, inactivos }
}

function leerActividad(columnas) {
  return fila => {
    const valores = leerEnteros(fila, [
      columnas.base,
      columnas.ocupados,
      columnas.desocupados,
      columnas.inactivos,
    ])
    if (!valores) return null
    const [base, ocupados, desocupados, inactivos] = valores
    return {
      actividad: { base, ocupados, desocupados, inactivos },
    }
  }
}

export function parsearHojaActividad(filas) {
  const columnas = mapaColumnas(filas)
  return parsearFilasDepartamento(filas, leerActividad(columnas), 'Activity')
}

export function parsearHojaActividadNacional(filas) {
  const columnas = mapaColumnas(filas)
  return parsearFilasNacionales(filas, leerActividad(columnas), 'Activity')
}

export function parsearLibroActividad(buffer) {
  return parsearHojaActividad(leerHojaDatos(buffer, 'Activity'))
}

export function parsearLibroActividadNacional(buffer) {
  return parsearHojaActividadNacional(leerHojaDatos(buffer, 'Activity'))
}
