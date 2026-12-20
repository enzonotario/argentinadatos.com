import { resolverArea } from '@/eph/normalizacion/areas.js'

function clavePobreza(fila) {
  const area = resolverArea(fila)
  return `${area.id}|${fila.anio}|${fila.semestre}`
}

function claveMercado(fila) {
  const area = resolverArea(fila)
  return `${area.id}|${fila.anio}|${fila.trimestre}`
}

function combinar(filasApi, filasCuadro, clave) {
  const porClave = new Map()
  for (const fila of filasCuadro || []) {
    porClave.set(clave(fila), fila)
  }
  for (const fila of filasApi || []) {
    porClave.set(clave(fila), fila)
  }
  return [...porClave.values()]
}

export function combinarPobreza(filasApi, filasCuadro) {
  return combinar(filasApi, filasCuadro, clavePobreza)
}

export function combinarMercado(filasApi, filasCuadro) {
  return combinar(filasApi, filasCuadro, claveMercado)
}
