export const PROVINCIAS_VAB = [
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
  {
    id: '94',
    nombre: 'Tierra del Fuego, Antártida e Islas del Atlántico Sur',
  },
]

export const JURISDICCION_NO_DISTRIBUIDO = {
  jurId: 99,
  tipo: 'no-distribuido',
  provinciaId: null,
  provincia: 'No distribuido',
}

export const TOTAL_NACIONAL = {
  tipo: 'total',
  provinciaId: null,
  provincia: 'Total nacional',
}

const PROVINCIA_POR_ID = new Map(PROVINCIAS_VAB.map(item => [item.id, item]))

export function provinciaIdDesdeJurId(jurId) {
  const numero = Number(jurId)
  if (!Number.isInteger(numero) || numero <= 0) return null
  if (numero === JURISDICCION_NO_DISTRIBUIDO.jurId) return null
  return String(numero).padStart(2, '0')
}

export function provinciaPorId(id) {
  return PROVINCIA_POR_ID.get(id) || null
}

export function clasificarJurisdiccion(jurId) {
  const numero = Number(jurId)
  if (numero === JURISDICCION_NO_DISTRIBUIDO.jurId) {
    return { ...JURISDICCION_NO_DISTRIBUIDO }
  }
  const provinciaId = provinciaIdDesdeJurId(numero)
  const provincia = provinciaPorId(provinciaId)
  if (!provincia) return null
  return {
    jurId: numero,
    tipo: 'provincia',
    provinciaId: provincia.id,
    provincia: provincia.nombre,
  }
}
