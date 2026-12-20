import { claveCelda } from '@/censo/2022/poblacion/parseo/valores.js'
import {
  leerEnteros,
  leerHojaDatos,
  parsearFilasDepartamento,
  parsearFilasNacionales,
} from '@/censo/2022/trabajo/parseo/hojas.js'

function mapaColumnas(filas) {
  const filaTipo = filas.find(fila =>
    (fila || []).some(celda =>
      claveCelda(celda).includes('obra social o prepaga'),
    ),
  )
  if (!filaTipo) {
    throw new Error('Health table is missing the Obra social o prepaga column')
  }

  const obraSocialPrepaga = filaTipo.findIndex(celda =>
    claveCelda(celda).includes('obra social o prepaga'),
  )
  const programasEstatales = filaTipo.findIndex(celda =>
    claveCelda(celda).includes('programas o planes estatales'),
  )
  const encabezado = filas.find(fila =>
    (fila || []).some(celda => {
      const clave = claveCelda(celda)
      return (
        clave.includes('no tiene obra social') ||
        clave.startsWith('poblacion total')
      )
    }),
  )
  const sinCobertura = encabezado
    ? encabezado.findIndex(celda =>
        claveCelda(celda).includes('no tiene obra social'),
      )
    : 5
  const base = encabezado
    ? encabezado.findIndex(celda =>
        claveCelda(celda).startsWith('poblacion total'),
      )
    : 2

  if (
    obraSocialPrepaga < 0 ||
    programasEstatales < 0 ||
    sinCobertura < 0 ||
    base < 0
  ) {
    throw new Error('Health table is missing required columns')
  }

  return { base, obraSocialPrepaga, programasEstatales, sinCobertura }
}

function leerSalud(columnas) {
  return fila => {
    const valores = leerEnteros(fila, [
      columnas.base,
      columnas.obraSocialPrepaga,
      columnas.programasEstatales,
      columnas.sinCobertura,
    ])
    if (!valores) return null
    const [base, obraSocialPrepaga, programasEstatales, sinCobertura] = valores
    return {
      salud: { base, obraSocialPrepaga, programasEstatales, sinCobertura },
    }
  }
}

export function parsearHojaSalud(filas) {
  const columnas = mapaColumnas(filas)
  return parsearFilasDepartamento(filas, leerSalud(columnas), 'Health')
}

export function parsearHojaSaludNacional(filas) {
  const columnas = mapaColumnas(filas)
  return parsearFilasNacionales(filas, leerSalud(columnas), 'Health')
}

export function parsearLibroSalud(buffer) {
  return parsearHojaSalud(leerHojaDatos(buffer, 'Health'))
}

export function parsearLibroSaludNacional(buffer) {
  return parsearHojaSaludNacional(leerHojaDatos(buffer, 'Health'))
}
