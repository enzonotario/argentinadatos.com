export const PROVINCIAS = [
  { id: '02', nombre: 'Ciudad Autónoma de Buenos Aires' },
  { id: '06', nombre: 'Buenos Aires' },
  { id: '10', nombre: 'Catamarca' },
  { id: '14', nombre: 'Córdoba' },
  { id: '18', nombre: 'Corrientes' },
  { id: '22', nombre: 'Chaco' },
  { id: '26', nombre: 'Chubut' },
  { id: '30', nombre: 'Entre Ríos' },
  { id: '34', nombre: 'Formosa' },
  { id: '38', nombre: 'Jujuy' },
  { id: '42', nombre: 'La Pampa' },
  { id: '46', nombre: 'La Rioja' },
  { id: '50', nombre: 'Mendoza' },
  { id: '54', nombre: 'Misiones' },
  { id: '58', nombre: 'Neuquén' },
  { id: '62', nombre: 'Río Negro' },
  { id: '66', nombre: 'Salta' },
  { id: '70', nombre: 'San Juan' },
  { id: '74', nombre: 'San Luis' },
  { id: '78', nombre: 'Santa Cruz' },
  { id: '82', nombre: 'Santa Fe' },
  { id: '86', nombre: 'Santiago del Estero' },
  { id: '90', nombre: 'Tucumán' },
  { id: '94', nombre: 'Tierra del Fuego' },
]

export const PROVINCIA_IDS = PROVINCIAS.map(provincia => provincia.id)

export function normalizarNombre(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

const ALIAS_PROVINCIA = {
  caba: '02',
  'ciudad autonoma de buenos aires': '02',
  'ciudad de buenos aires': '02',
  ciudad: '02',
  'buenos aires': '06',
  catamarca: '10',
  cordoba: '14',
  corrientes: '18',
  chaco: '22',
  chubut: '26',
  'entre rios': '30',
  formosa: '34',
  jujuy: '38',
  'la pampa': '42',
  'la rioja': '46',
  mendoza: '50',
  misiones: '54',
  neuquen: '58',
  'rio negro': '62',
  salta: '66',
  'san juan': '70',
  'san luis': '74',
  'santa cruz': '78',
  'santa fe': '82',
  'santiago del estero': '86',
  tucuman: '90',
  'tierra del fuego': '94',
  'tierra del fuego antartida e islas del atlantico sur': '94',
}

export function resolverProvinciaId(texto) {
  const clave = normalizarNombre(texto)
  if (!clave || clave === 'total' || clave === 'concepto') return null
  if (ALIAS_PROVINCIA[clave]) return ALIAS_PROVINCIA[clave]

  const sheetId = String(texto || '').match(/^(\d{2})\b/)
  if (sheetId && PROVINCIA_IDS.includes(sheetId[1])) return sheetId[1]

  for (const [nombre, id] of Object.entries(ALIAS_PROVINCIA)) {
    if (clave.includes(nombre)) return id
  }

  return null
}

export function provinciaPorId(id) {
  return PROVINCIAS.find(provincia => provincia.id === id) || null
}
