import {
  ALIAS_PROVINCIA,
  normalizarNombre,
  resolverProvinciaId,
} from '@/geo/normalizacion/nombres.js'

export const PROVINCIAS_OPEX = [
  {
    id: '02',
    nombre: 'Ciudad Autónoma de Buenos Aires',
    region: 'Pampeana',
  },
  { id: '06', nombre: 'Buenos Aires', region: 'Pampeana' },
  { id: '10', nombre: 'Catamarca', region: 'Noroeste' },
  { id: '14', nombre: 'Córdoba', region: 'Pampeana' },
  { id: '18', nombre: 'Corrientes', region: 'Noreste' },
  { id: '22', nombre: 'Chaco', region: 'Noreste' },
  { id: '26', nombre: 'Chubut', region: 'Patagonia' },
  { id: '30', nombre: 'Entre Ríos', region: 'Pampeana' },
  { id: '34', nombre: 'Formosa', region: 'Noreste' },
  { id: '38', nombre: 'Jujuy', region: 'Noroeste' },
  { id: '42', nombre: 'La Pampa', region: 'Pampeana' },
  { id: '46', nombre: 'La Rioja', region: 'Noroeste' },
  { id: '50', nombre: 'Mendoza', region: 'Cuyo' },
  { id: '54', nombre: 'Misiones', region: 'Noreste' },
  { id: '58', nombre: 'Neuquén', region: 'Patagonia' },
  { id: '62', nombre: 'Río Negro', region: 'Patagonia' },
  { id: '66', nombre: 'Salta', region: 'Noroeste' },
  { id: '70', nombre: 'San Juan', region: 'Cuyo' },
  { id: '74', nombre: 'San Luis', region: 'Cuyo' },
  { id: '78', nombre: 'Santa Cruz', region: 'Patagonia' },
  { id: '82', nombre: 'Santa Fe', region: 'Pampeana' },
  { id: '86', nombre: 'Santiago del Estero', region: 'Noroeste' },
  { id: '90', nombre: 'Tucumán', region: 'Noroeste' },
  {
    id: '94',
    nombre: 'Tierra del Fuego, Antártida e Islas del Atlántico Sur',
    region: 'Patagonia',
  },
]

const PROVINCIA_POR_ID = new Map(PROVINCIAS_OPEX.map(item => [item.id, item]))

const ALIAS_EXTRA = {
  'tierra del fuego': '94',
  'ciudad de buenos aires': '02',
  caba: '02',
}

export const REGIONES_OPEX = [
  { id: 'pampeana', nombre: 'Pampeana', aliases: ['pampeana'] },
  { id: 'patagonia', nombre: 'Patagonia', aliases: ['patagonia'] },
  {
    id: 'noroeste',
    nombre: 'Noroeste',
    aliases: ['noroeste', 'noroeste noa', 'noa'],
  },
  { id: 'cuyo', nombre: 'Cuyo', aliases: ['cuyo'] },
  {
    id: 'noreste',
    nombre: 'Noreste',
    aliases: ['noreste', 'noreste nea', 'nea'],
  },
]

const REGION_POR_CLAVE = new Map()
for (const region of REGIONES_OPEX) {
  for (const alias of region.aliases) {
    REGION_POR_CLAVE.set(alias, region)
  }
}

export function claveEtiqueta(valor) {
  return normalizarNombre(valor)
}

export function provinciaPorId(id) {
  return PROVINCIA_POR_ID.get(id) || null
}

export function resolverProvinciaOpex(texto, { exacto = false } = {}) {
  const clave = claveEtiqueta(texto)
  if (!clave) return null
  if (ALIAS_EXTRA[clave]) return ALIAS_EXTRA[clave]
  if (ALIAS_PROVINCIA[clave]) return ALIAS_PROVINCIA[clave]
  if (exacto) {
    if (clave.startsWith('tierra del fuego')) return '94'
    return null
  }
  const id = resolverProvinciaId(texto)
  if (id) return id
  if (clave.startsWith('tierra del fuego')) return '94'
  return null
}

export function resolverRegionOpex(texto) {
  const clave = claveEtiqueta(texto)
  return REGION_POR_CLAVE.get(clave) || null
}

export function clasificarFilaOpex(
  etiquetaRegion,
  etiquetaProvincia,
  { exacto = false } = {},
) {
  const provinciaNombre = etiquetaProvincia || ''
  const regionNombre = etiquetaRegion || ''
  const claveProvincia = claveEtiqueta(provinciaNombre)
  const claveRegion = claveEtiqueta(regionNombre)
  const claveUnica = claveProvincia || claveRegion

  if (
    claveUnica === 'total' ||
    claveUnica === 'total general' ||
    claveUnica === 'total del pais'
  ) {
    return {
      tipo: 'total',
      provinciaId: null,
      provincia: 'Total',
      region: null,
    }
  }

  const provinciaId =
    resolverProvinciaOpex(provinciaNombre, { exacto }) ||
    (!regionNombre ? resolverProvinciaOpex(regionNombre, { exacto }) : null)
  if (provinciaId) {
    const provincia = provinciaPorId(provinciaId)
    return {
      tipo: 'provincia',
      provinciaId,
      provincia: provincia.nombre,
      region: provincia.region,
    }
  }

  const region =
    resolverRegionOpex(regionNombre) || resolverRegionOpex(provinciaNombre)
  if (region && !provinciaNombre) {
    return {
      tipo: 'region',
      provinciaId: null,
      provincia: region.nombre,
      region: region.nombre,
    }
  }

  if (
    claveUnica.includes('extranjero') ||
    claveUnica.includes('plataforma continental')
  ) {
    const tipo =
      claveUnica === 'plataforma continental'
        ? 'plataforma'
        : claveUnica === 'extranjero'
          ? 'extranjero'
          : 'extranjero'
    return {
      tipo,
      provinciaId: null,
      provincia: textoCanonicoEspecial(claveUnica),
      region: null,
    }
  }

  if (claveUnica === 'indeterminado') {
    return {
      tipo: 'indeterminado',
      provinciaId: null,
      provincia: 'Indeterminado',
      region: null,
    }
  }

  return null
}

function textoCanonicoEspecial(clave) {
  if (clave === 'extranjero') return 'Extranjero'
  if (clave === 'plataforma continental') return 'Plataforma continental'
  return 'Extranjero y plataforma continental'
}

export function esFilaPie(texto) {
  const clave = claveEtiqueta(texto)
  if (!clave) return false
  return (
    clave.startsWith('nota') ||
    clave.startsWith('fuente') ||
    clave.startsWith('fecha de ultima actualizacion') ||
    clave.startsWith('dato provisorio') ||
    clave.includes('dato confidencial') ||
    clave.startsWith('s dato') ||
    clave.startsWith('1 el usmca') ||
    clave.startsWith('2 desde febrero')
  )
}

export function slugOpex(texto) {
  return claveEtiqueta(texto).replace(/\s+/g, '-')
}
