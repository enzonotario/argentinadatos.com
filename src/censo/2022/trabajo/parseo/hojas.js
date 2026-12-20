import { leerHojasCuadro } from '@/censo/2022/poblacion/parseo/leerLibro.js'
import {
  claveCelda,
  codigoCincoDigitos,
  codigoJurisdiccion,
  parsearEnteroOpcional,
  textoCelda,
} from '@/censo/2022/poblacion/parseo/valores.js'
import {
  ALIAS_PROVINCIA,
  resolverProvinciaId,
} from '@/geo/normalizacion/nombres.js'

export function esFilaAgregada(nombre) {
  const clave = claveCelda(nombre)
  return (
    clave.includes('partidos del gran buenos aires') ||
    clave.includes('resto de partidos') ||
    clave.includes('resto de la provincia')
  )
}

export function nombreFila(fila) {
  const segunda = textoCelda(fila?.[1])
  if (segunda) return segunda
  return textoCelda(fila?.[0])
}

export function esTotalNacional(nombre) {
  const clave = claveCelda(nombre)
  return clave === 'total' || clave === 'total del pais'
}

export function provinciaIdDesdeNombre(nombre) {
  const clave = claveCelda(nombre)
    .replace(/\(\d+\)/g, '')
    .replace(/^provincia de(?:l)?\s+/, '')
    .replace(/^provincia\s+/, '')
    .trim()
  if (!clave) return null
  if (ALIAS_PROVINCIA[clave]) return ALIAS_PROVINCIA[clave]
  return resolverProvinciaId(clave)
}

export function leerHojaDatos(buffer, etiqueta) {
  const hojas = leerHojasCuadro(buffer)
  if (!hojas.length) {
    throw new Error(`${etiqueta} workbook has no data sheets`)
  }
  return hojas[0].filas
}

export function parsearFilasDepartamento(filas, leerCampos, etiqueta) {
  const departamentos = []
  let jurisdiccion = null

  for (const fila of filas) {
    const nombre = nombreFila(fila)
    if (!nombre || esFilaAgregada(nombre)) continue

    const campos = leerCampos(fila)
    if (!campos) continue

    const id = codigoCincoDigitos(fila?.[0])
    const registro = { id, nombre, ...campos }

    if (id) {
      departamentos.push(registro)
      continue
    }

    if (
      !jurisdiccion &&
      (claveCelda(nombre) === 'total' ||
        codigoJurisdiccion(fila?.[0]) ||
        provinciaIdDesdeNombre(nombre) ||
        claveCelda(nombre).startsWith('ciudad autonoma'))
    ) {
      jurisdiccion = { ...registro, id: null }
    }
  }

  if (!jurisdiccion) {
    throw new Error(`${etiqueta} table is missing the jurisdiction total row`)
  }

  return { jurisdiccion, departamentos }
}

export function parsearFilasNacionales(filas, leerCampos, etiqueta) {
  const provincias = []
  let pais = null

  for (const fila of filas) {
    const nombre = nombreFila(fila)
    if (!nombre || esFilaAgregada(nombre)) continue

    const campos = leerCampos(fila)
    if (!campos) continue

    if (esTotalNacional(nombre) || claveCelda(fila?.[0]) === 'total del pais') {
      if (!pais) pais = { id: '00', nombre: 'Total del país', ...campos }
      continue
    }

    const id = provinciaIdDesdeNombre(nombre)
    if (!id) continue
    provincias.push({ id, nombre, ...campos })
  }

  if (!pais) {
    throw new Error(`${etiqueta} national table is missing the country total`)
  }
  if (provincias.length !== 24) {
    throw new Error(
      `${etiqueta} national table has ${provincias.length} jurisdictions`,
    )
  }

  return { pais, provincias }
}

export function leerEnteros(fila, indices) {
  const valores = indices.map(indice => parsearEnteroOpcional(fila?.[indice]))
  if (valores.every(valor => valor == null)) return null
  return valores
}
