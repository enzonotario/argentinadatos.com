import { normalizarEtiqueta } from '@/elecciones/catalogo.js'

export const LICENCIA_WIKIPEDIA = 'CC-BY-SA-4.0'

// Add an entry here to publish polls for another election.
export const FUENTES_ENCUESTAS = [
  {
    eleccionId: '2027-nacional-general',
    pagina: '2027 Argentine general election',
  },
]

export function rutaEncuestas(id) {
  return `/elecciones/${id}/encuestas`
}

export function slug(valor) {
  return normalizarEtiqueta(valor)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

// Spanish names keyed by the Wikipedia article titles and abbreviations.
const ESPACIOS = [
  ['La Libertad Avanza', ['La Libertad Avanza', 'LLA']],
  ['Fuerza Patria', ['Homeland Force', 'Fuerza Patria', 'FP']],
  [
    'Provincias Unidas',
    [
      'United Provinces',
      'United Provinces (political coalition)',
      'Provincias Unidas',
      'PU',
    ],
  ],
  ['PRO', ['Republican Proposal', 'Propuesta Republicana', 'PRO']],
  ['UCR', ['Radical Civic Union', 'Unión Cívica Radical', 'UCR']],
  [
    'Frente de Izquierda y de Trabajadores - Unidad',
    [
      "Workers' Left Front",
      'Frente de Izquierda y de Trabajadores - Unidad',
      'FIT-U',
      'FITU',
      'FIT',
    ],
  ],
  [
    'Partido Justicialista',
    ['Justicialist Party', 'Partido Justicialista', 'PJ'],
  ],
  ['Frente Renovador', ['Renewal Front', 'Frente Renovador', 'FR']],
  [
    'Principios y Valores',
    ['Principles and Values', 'Principios y Valores', 'PyV'],
  ],
  ['Patria Grande', ['Patria Grande Front', 'Patria Grande', 'PG']],
  [
    'Partido Demócrata',
    ['Democratic Party (Argentina)', 'Partido Demócrata', 'PD'],
  ],
  [
    'Encuentro Republicano Federal',
    ['Federal Republican Encounter', 'Encuentro Republicano Federal', 'ERF'],
  ],
  [
    'Unión por la Patria',
    ['Union for the Homeland', 'Unión por la Patria', 'UP'],
  ],
  [
    'Juntos por el Cambio',
    ['Juntos por el Cambio', 'Together for Change', 'JxC'],
  ],
  [
    'Independiente',
    ['Independent', 'Independent politician', 'Ind.', 'Ind', 'Independiente'],
  ],
]

const TABLA_ESPACIOS = new Map(
  ESPACIOS.flatMap(([nombre, alias]) =>
    alias.map(item => [normalizarEtiqueta(item), nombre]),
  ),
)

export function espacioDesde(valor) {
  return (
    TABLA_ESPACIOS.get(normalizarEtiqueta(String(valor).replace(/_/g, ' '))) ??
    null
  )
}
