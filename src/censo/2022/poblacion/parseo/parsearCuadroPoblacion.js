import { leerHojasCuadro } from '@/censo/2022/poblacion/parseo/leerLibro.js'
import {
  claveCelda,
  codigoCincoDigitos,
  codigoJurisdiccion,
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

export function parsearHojaPoblacion(filas) {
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
      poblacion2010: parsearEnteroOpcional(fila?.[2]),
      poblacion: parsearEnteroOpcional(fila?.[3]),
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
    throw new Error('Population table is missing the jurisdiction total row')
  }

  return { jurisdiccion, departamentos }
}

export function parsearLibroPoblacion(buffer) {
  const hojas = leerHojasCuadro(buffer)
  if (!hojas.length) throw new Error('Population workbook has no data sheets')
  return parsearHojaPoblacion(hojas[0].filas)
}
