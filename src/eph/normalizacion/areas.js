import { AREAS_EPH } from '@/eph/catalogo.js'
import { normalizarNombre } from '@/geo/normalizacion/nombres.js'

const POR_CODIGO = new Map()
const POR_NOMBRE = new Map()
const POR_NOMBRE_CUADRO = new Map()

for (const area of AREAS_EPH) {
  if (area.codigo != null) {
    POR_CODIGO.set(Number(area.codigo), area)
  }
  for (const nombre of area.nombres) {
    POR_NOMBRE.set(normalizarNombre(nombre), area)
  }
  POR_NOMBRE.set(normalizarNombre(area.nombre), area)
  POR_NOMBRE.set(normalizarNombre(area.id), area)
}

for (const area of AREAS_EPH) {
  // Spreadsheet label "Gran Buenos Aires" is the region, not aglomerado 01.
  if (area.id === '01') continue
  for (const nombre of area.nombres) {
    POR_NOMBRE_CUADRO.set(normalizarNombre(nombre), area)
  }
  POR_NOMBRE_CUADRO.set(normalizarNombre(area.nombre), area)
  POR_NOMBRE_CUADRO.set(normalizarNombre(area.id), area)
}

const AREAS_PUBLICADAS_CUADRO = AREAS_EPH.filter(area => area.id !== '01')

function tipoDesdeNombre(nombre) {
  const clave = normalizarNombre(nombre)
  if (clave.includes('total')) return 'total'
  if (
    clave.includes('region') ||
    [
      'cuyo',
      'nea',
      'noa',
      'noreste',
      'noroeste',
      'pampeana',
      'patagonia',
      'patagonica',
    ].includes(clave)
  ) {
    return 'region'
  }
  return 'aglomerado'
}

function idDesdeFila(fila) {
  if (fila.area_geografica_cod != null && fila.area_geografica_cod !== '') {
    return String(fila.area_geografica_cod).padStart(2, '0')
  }
  const nombre = String(fila.area_geografica_nom || '').trim()
  return nombre || 'desconocido'
}

export function limpiarNombreCuadro(nombre) {
  return String(nombre || '')
    .replace(/\u00a0/g, ' ')
    .replace(/\(\d+\)/g, ' ')
    .replace(/\*+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function resolverAreaCuadro(nombre) {
  const clave = normalizarNombre(limpiarNombreCuadro(nombre))
  if (!clave) return null
  return POR_NOMBRE_CUADRO.get(clave) || null
}

export function areasPublicadasCuadro() {
  return AREAS_PUBLICADAS_CUADRO
}

export function resolverArea(fila) {
  const codigo =
    fila.area_geografica_cod == null || fila.area_geografica_cod === ''
      ? null
      : Number(fila.area_geografica_cod)
  if (codigo != null && POR_CODIGO.has(codigo)) {
    return POR_CODIGO.get(codigo)
  }

  const nombre = String(fila.area_geografica_nom || '').trim()
  const porNombre = POR_NOMBRE.get(normalizarNombre(nombre))
  if (porNombre) return porNombre

  return {
    id: idDesdeFila(fila),
    codigo,
    nombres: [nombre],
    nombre: nombre || idDesdeFila(fila),
    tipo: tipoDesdeNombre(nombre),
    provinciaId: null,
    lat: null,
    lon: null,
    departamentos: [],
  }
}

export function metadatosArea(area) {
  return {
    id: area.id,
    nombre: area.nombre,
    tipo: area.tipo,
    provinciaId: area.provinciaId,
    lat: area.lat,
    lon: area.lon,
    departamentos: [...area.departamentos],
  }
}

export function ordenarAreas(a, b) {
  const rango = { total: 0, region: 1, aglomerado: 2 }
  const tipo = (rango[a.tipo] ?? 9) - (rango[b.tipo] ?? 9)
  if (tipo !== 0) return tipo
  return a.nombre.localeCompare(b.nombre, 'es')
}
