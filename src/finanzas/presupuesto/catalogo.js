import { PROVINCIAS } from '@/finanzas/provincias/provincias.js'

export const UNIDAD_MILLONES = 'millones de pesos'

export const FUENTE_DGSIAF =
  'Ministerio de Economía - DGSIAF / Presupuesto Abierto'

export const NOTA_CABA =
  'La Ciudad Autónoma de Buenos Aires concentra una parte importante del gasto de la administración central y de organismos con sede en CABA. Esos montos no equivalen al gasto público ejecutado en beneficio exclusivo de los residentes de la Ciudad.'

export const OTROS_UBICACION = [
  { id: '96', nombre: 'Interprovincial' },
  { id: '97', nombre: 'Nacional' },
  { id: '98', nombre: 'Binacional' },
  { id: '99', nombre: 'No clasificado' },
  { id: '95', nombre: 'Exterior' },
]

export const FINALIDADES = [
  {
    id: 1,
    nombre: 'Administración gubernamental',
    funciones: [
      { id: 1, nombre: 'Legislativa' },
      { id: 2, nombre: 'Judicial' },
      { id: 3, nombre: 'Dirección superior ejecutiva' },
      { id: 4, nombre: 'Relaciones exteriores' },
      { id: 5, nombre: 'Relaciones interiores' },
      { id: 6, nombre: 'Administración fiscal' },
      { id: 7, nombre: 'Control de la gestión pública' },
      { id: 8, nombre: 'Información y estadística básicas' },
    ],
  },
  {
    id: 2,
    nombre: 'Defensa y seguridad',
    funciones: [
      { id: 1, nombre: 'Defensa' },
      { id: 2, nombre: 'Seguridad interior' },
      { id: 3, nombre: 'Sistema penal' },
      { id: 4, nombre: 'Inteligencia' },
    ],
  },
  {
    id: 3,
    nombre: 'Servicios sociales',
    funciones: [
      { id: 1, nombre: 'Salud' },
      { id: 2, nombre: 'Promoción y asistencia social' },
      { id: 3, nombre: 'Seguridad social' },
      { id: 4, nombre: 'Educación y cultura' },
      { id: 5, nombre: 'Ciencia, tecnología e innovación' },
      { id: 6, nombre: 'Trabajo' },
      { id: 7, nombre: 'Vivienda y urbanismo' },
      { id: 8, nombre: 'Agua potable y alcantarillado' },
      { id: 9, nombre: 'Otros servicios urbanos' },
    ],
  },
  {
    id: 4,
    nombre: 'Servicios económicos',
    funciones: [
      { id: 1, nombre: 'Energía, combustibles y minería' },
      { id: 2, nombre: 'Comunicaciones' },
      { id: 3, nombre: 'Transporte' },
      { id: 4, nombre: 'Ecología y desarrollo sostenible' },
      { id: 5, nombre: 'Agricultura, ganadería y pesca' },
      { id: 6, nombre: 'Industria' },
      { id: 7, nombre: 'Comercio, turismo y otros servicios' },
      { id: 8, nombre: 'Seguros y finanzas' },
    ],
  },
  {
    id: 5,
    nombre: 'Deuda pública',
    funciones: [{ id: 1, nombre: 'Servicio de la deuda pública' }],
  },
]

export const PROVINCIA_IDS_GEOREF = PROVINCIAS.map(provincia => provincia.id)

export function idGeorefDesdeDgsiaf(valor) {
  const n = Number.parseInt(String(valor ?? '').trim(), 10)
  if (!Number.isFinite(n)) return null
  return String(n).padStart(2, '0')
}

export function esProvinciaGeoref(id) {
  return PROVINCIA_IDS_GEOREF.includes(id)
}

export function esOtroUbicacion(id) {
  return OTROS_UBICACION.some(item => item.id === id)
}
