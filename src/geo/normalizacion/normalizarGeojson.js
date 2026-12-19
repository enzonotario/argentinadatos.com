import { simplificarGeometria } from '@/geo/normalizacion/simplificarGeometria.js'

const TAMANIO_MAX_DEPARTAMENTOS = 1_200_000

function propiedadesDepartamento(feature) {
  const props = feature.properties || {}
  const provincia = props.provincia || {}

  return {
    id: String(props.id).padStart(5, '0'),
    nombre: props.nombre,
    provinciaId: String(provincia.id || props.id).padStart(2, '0'),
    provinciaNombre: provincia.nombre || props.nombre,
  }
}

function propiedadesProvincia(feature) {
  const props = feature.properties || {}
  const id = String(props.id).padStart(2, '0')

  return {
    id,
    nombre: props.nombre,
    provinciaId: id,
    provinciaNombre: props.nombre,
  }
}

function normalizarColeccion(geojson, mapearPropiedades, opciones) {
  const features = (geojson.features || []).map(feature => ({
    type: 'Feature',
    properties: mapearPropiedades(feature),
    geometry: simplificarGeometria(feature.geometry, opciones),
  }))

  features.sort((a, b) => a.properties.id.localeCompare(b.properties.id))

  return {
    type: 'FeatureCollection',
    features,
  }
}

export function normalizarDepartamentos(geojson, opciones = {}) {
  return normalizarColeccion(geojson, propiedadesDepartamento, opciones)
}

export function normalizarProvincias(geojson, opciones = {}) {
  return normalizarColeccion(geojson, propiedadesProvincia, opciones)
}

export function tamanioJson(valor) {
  return Buffer.byteLength(JSON.stringify(valor), 'utf8')
}

export function simplificarDepartamentosHastaLimite(geojson) {
  const intentos = [
    { decimales: 5, epsilon: 0 },
    { decimales: 5, epsilon: 0.00005 },
    { decimales: 4, epsilon: 0.0001 },
    { decimales: 4, epsilon: 0.0002 },
  ]

  let ultimo = null

  for (const opciones of intentos) {
    ultimo = normalizarDepartamentos(geojson, opciones)
    if (tamanioJson(ultimo) <= TAMANIO_MAX_DEPARTAMENTOS) {
      return ultimo
    }
  }

  return ultimo
}

export function indiceDesdeDepartamentos(coleccion) {
  return coleccion.features.map(feature => ({
    id: feature.properties.id,
    nombre: feature.properties.nombre,
    provinciaId: feature.properties.provinciaId,
    provinciaNombre: feature.properties.provinciaNombre,
  }))
}
