import { leerHojasCuadro } from '@/censo/2022/poblacion/parseo/leerLibro.js'
import {
  claveCelda,
  codigoCincoDigitos,
  codigoJurisdiccion,
  parsearDecimalOpcional,
  parsearEnteroOpcional,
  textoCelda,
} from '@/censo/2022/poblacion/parseo/valores.js'

function esFilaAgregada(nombre) {
  const clave = claveCelda(nombre)
  return (
    clave.includes('partidos del gran buenos aires') ||
    clave.includes('resto de partidos') ||
    clave.includes('resto de la provincia')
  )
}

function columnasDensidad(filas) {
  const filaAnio = filas.find(fila =>
    (fila || []).some(
      celda => Number(celda) === 2022 || textoCelda(celda) === '2022',
    ),
  )
  const filaMedida = filas.find(fila =>
    (fila || []).some(celda => {
      const clave = claveCelda(celda)
      return clave.includes('densidad') && clave.includes('hab')
    }),
  )
  if (!filaMedida) {
    throw new Error('Density table is missing the density header')
  }

  const indicesDensidad = []
  const indicesPoblacion = []
  for (let i = 0; i < filaMedida.length; i++) {
    const clave = claveCelda(filaMedida[i])
    if (clave.includes('densidad') && clave.includes('hab')) {
      indicesDensidad.push(i)
    }
    if (clave.includes('poblacion')) indicesPoblacion.push(i)
  }

  const densidad = indicesDensidad.at(-1)
  const poblacion = indicesPoblacion.at(-1)
  if (densidad == null || poblacion == null) {
    throw new Error(
      'Density table is missing 2022 population or density columns',
    )
  }

  return {
    superficie: 2,
    poblacion,
    densidad,
    tiene2010: Boolean(filaAnio),
  }
}

export function parsearHojaDensidad(filas) {
  const columnas = columnasDensidad(filas)
  const departamentos = []
  let jurisdiccion = null

  for (const fila of filas) {
    const nombre = textoCelda(fila?.[1])
    if (!nombre || esFilaAgregada(nombre)) continue

    const id = codigoCincoDigitos(fila?.[0])
    const provinciaId = codigoJurisdiccion(fila?.[0])
    const registro = {
      id,
      nombre,
      superficieKm2: parsearDecimalOpcional(fila?.[columnas.superficie]),
      poblacion: parsearEnteroOpcional(fila?.[columnas.poblacion]),
      densidad: parsearDecimalOpcional(fila?.[columnas.densidad]),
    }

    if (id) {
      departamentos.push(registro)
      continue
    }

    if (!jurisdiccion && (claveCelda(nombre) === 'total' || provinciaId)) {
      jurisdiccion = registro
    }
  }

  if (!jurisdiccion) {
    throw new Error('Density table is missing the jurisdiction total row')
  }

  return { jurisdiccion, departamentos }
}

export function parsearLibroDensidad(buffer) {
  const hojas = leerHojasCuadro(buffer)
  if (!hojas.length) throw new Error('Density workbook has no data sheets')
  return parsearHojaDensidad(hojas[0].filas)
}
