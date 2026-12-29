export const LICENCIA_DINE = 'CC-BY-4.0'

export const PAGINA_DINE =
  'https://www.argentina.gob.ar/dine/resultados-electorales'

export const URL_BASE_DINE = 'https://www.argentina.gob.ar/sites/default/files'

export const PAGINA_RESULTADOS_2025 =
  'https://datos.mininterior.gob.ar/dataset/947e871a-650e-4b63-8939-ecb29acb717c'

export const URL_RESULTADOS_2025 = `${PAGINA_RESULTADOS_2025}/resource/a24110fb-bfcf-47a6-8aa7-2e53dab9caf5/download/elecciones_legislativas_2025.zip`

export const CONSULTADO = '2026-12-29'

export const RUTAS_RESERVADAS = ['calendario', 'agrupaciones']

export const PATRON_ID_ELECCION =
  /^\d{4}-[a-z]+(-[a-z]+)*-(paso|general|balotaje)$/

export const ESTADOS = ['prevista', 'convocada', 'realizada', 'suspendida']

export const ESTADOS_PASO = [
  'convocada',
  'vigente',
  'suspendida',
  'sin-paso',
  'sin-datos',
]

export const RECUENTOS = ['provisorio', 'definitivo']

// DINE district ids 1..24 mapped to the INDEC province ids used by /v1/geo.
export const PROVINCIAS = [
  ['02', 'caba', 'Ciudad Autónoma de Buenos Aires'],
  ['06', 'buenos-aires', 'Buenos Aires'],
  ['10', 'catamarca', 'Catamarca'],
  ['14', 'cordoba', 'Córdoba'],
  ['18', 'corrientes', 'Corrientes'],
  ['22', 'chaco', 'Chaco'],
  ['26', 'chubut', 'Chubut'],
  ['30', 'entre-rios', 'Entre Ríos'],
  ['34', 'formosa', 'Formosa'],
  ['38', 'jujuy', 'Jujuy'],
  ['42', 'la-pampa', 'La Pampa'],
  ['46', 'la-rioja', 'La Rioja'],
  ['50', 'mendoza', 'Mendoza'],
  ['54', 'misiones', 'Misiones'],
  ['58', 'neuquen', 'Neuquén'],
  ['62', 'rio-negro', 'Río Negro'],
  ['66', 'salta', 'Salta'],
  ['70', 'san-juan', 'San Juan'],
  ['74', 'san-luis', 'San Luis'],
  ['78', 'santa-cruz', 'Santa Cruz'],
  ['82', 'santa-fe', 'Santa Fe'],
  ['86', 'santiago-del-estero', 'Santiago del Estero'],
  ['90', 'tucuman', 'Tucumán'],
  [
    '94',
    'tierra-del-fuego',
    'Tierra del Fuego, Antártida e Islas del Atlántico Sur',
  ],
].map(([id, slug, nombre], i) => ({ id, slug, nombre, distrito: i + 1 }))

export function provinciaPorDistrito(distrito) {
  return PROVINCIAS[Number(distrito) - 1] ?? null
}

export function provinciaPorSlug(slug) {
  const provincia = PROVINCIAS.find(item => item.slug === slug)
  if (!provincia) throw new Error(`Unknown province slug ${slug}`)
  return provincia
}

export function provinciaPublica(provincia) {
  if (!provincia) return null
  return { id: provincia.id, slug: provincia.slug, nombre: provincia.nombre }
}

export function idEleccion(anio, ambito, tipo) {
  return `${anio}-${ambito}-${tipo}`
}

export const CARGOS_CON_RESULTADOS = {
  presidente: { nombre: 'Presidente y vicepresidente', dine: 1 },
  'senador-nacional': { nombre: 'Senadores nacionales', dine: 2 },
  'diputado-nacional': { nombre: 'Diputados nacionales', dine: 3 },
  gobernador: { nombre: 'Gobernador y vicegobernador', dine: 4 },
}

export function nombreCargo(cargo, provinciaId) {
  if (cargo === 'gobernador' && provinciaId === '02') {
    return 'Jefe y vicejefe de Gobierno'
  }
  return CARGOS_CON_RESULTADOS[cargo].nombre
}

const CARGOS_DINE = {
  presidente: ['PRESIDENTE', 'PRESIDENTE/A', 'PRESIDENTE Y VICE'],
  'senador-nacional': [
    'SENADOR NACIONAL',
    'SENADOR/A NACIONAL',
    'SENADORES NACIONALES',
    'SENADORES/AS NACIONALES',
  ],
  'diputado-nacional': [
    'DIPUTADO NACIONAL',
    'DIPUTADO/A NACIONAL',
    'DIPUTADOS NACIONALES',
    'DIPUTADOS/AS NACIONALES',
  ],
  gobernador: [
    'GOBERNADOR',
    'GOBERNADOR/A',
    'GOBERNADOR Y VICE',
    'JEFE DE GOBIERNO',
    'JEFE/A DE GOBIERNO',
  ],
}

const CARGOS_FUERA_DE_ALCANCE = [
  'INTENDENTE',
  'INTENDENTE/A',
  'INTENDENTES',
  'CONCEJAL',
  'CONCEJAL/A',
  'CONCEJALES',
  'CONCEJALES/AS',
  'SENADOR PROVINCIAL',
  'SENADOR/A PROVINCIAL',
  'SENADORES PROVINCIALES',
  'SENADORES/AS PROVINCIALES',
  'DIPUTADO PROVINCIAL',
  'DIPUTADO/A PROVINCIAL',
  'DIPUTADOS PROVINCIALES',
  'DIPUTADOS/AS PROVINCIALES',
  'DIPUTADO/A PROVINCIAL DEPARTAMENTAL',
  'DIPUTADO/AS PROVINCIALES DEPARTAMENTALES',
  'DIPUTADOS/AS PROVINCIALES DEPARTAMENTALES',
  'DIPUTADO/A PROVINCIAL POR MUNICIPIO',
  'DIPUTADO/A PROVINCIAL PROPORCIONAL',
  'DIPUTADOS/AS PROVINCIALES PROPORCIONALES',
  'DIPUTADO/A PROVINCIAL DISTRITO ÚNICO',
  'DIPUTADOS/AS PROVINCIALES DISTRITO ÚNICO',
  'DIPUTADO/A DE LA CIUDAD',
  'DIPUTADOS/AS DE LA CIUDAD',
  'DIPUTADOS/AS DE LA CIUDAD AUTONOMA',
  'LEGISLADOR/A DEPARTAMENTAL',
  'LEGISLADOR/A CIRCUITAL',
  'LEGISLADOR/A DISTRITO ÚNICO',
  'LEGISLADOR/A PROPORCIONAL',
  'MIEMBRO DE JUNTA COMUNAL',
  'MIEMBROS DE JUNTA COMUNAL',
  'MIEMBROS DE LA JUNTA COMUNAL',
  'PARLAMENTARIO/A MERCOSUR NACIONAL',
  'PARLAMENTARIO/A MERCOSUR PROVINCIAL',
  'PARLAMENTARIOS MERCOSUR NACIONALES',
  'PARLAMENTARIOS MERCOSUR PROVINCIALES',
  'PARLAMENTO MERCOSUR NACIONAL',
  'PARLAMENTO MERCOSUR REGIONAL',
]

export function normalizarEtiqueta(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase()
}

const TABLA_CARGOS = new Map([
  ...Object.entries(CARGOS_DINE).flatMap(([cargo, nombres]) =>
    nombres.map(nombre => [normalizarEtiqueta(nombre), cargo]),
  ),
  ...CARGOS_FUERA_DE_ALCANCE.map(nombre => [normalizarEtiqueta(nombre), null]),
])

// Returns the API cargo, or null for offices outside this stage.
export function cargoDesdeDine(nombre, cargoId) {
  const clave = normalizarEtiqueta(nombre)
  if (!TABLA_CARGOS.has(clave)) {
    throw new Error(`Unknown DINE cargo "${nombre}" (id ${cargoId})`)
  }
  const cargo = TABLA_CARGOS.get(clave)
  const id = Number(cargoId)
  if (cargo ? CARGOS_CON_RESULTADOS[cargo].dine !== id : id <= 4) {
    throw new Error(`DINE cargo "${nombre}" does not match id ${cargoId}`)
  }
  return cargo
}

export const TIPOS_VOTO = {
  POSITIVO: 'votosPositivos',
  'EN BLANCO': 'votosEnBlanco',
  BLANCOS: 'votosEnBlanco',
  NULO: 'votosNulos',
  NULOS: 'votosNulos',
  RECURRIDO: 'votosRecurridos',
  RECURRIDOS: 'votosRecurridos',
  IMPUGNADO: 'votosImpugnados',
  IMPUGNADOS: 'votosImpugnados',
  COMANDO: 'votosComando',
}

export const CAMPOS_VOTOS = [
  'votosPositivos',
  'votosEnBlanco',
  'votosNulos',
  'votosRecurridos',
  'votosImpugnados',
  'votosComando',
]

export const TIPOS_MESA = {
  NATIVOS: 'nativos',
  NATIVO: 'nativos',
  EXTRANJEROS: 'extranjeros',
  EXTRANJERO: 'extranjeros',
}

// COMANDO rows belong to the same mesa as the NORMAL rows.
export const TIPOS_PADRON = ['NORMAL', 'COMANDO']

export const TIPOS_ELECCION_DINE = {
  PASO: 'paso',
  GENERAL: 'general',
  GENERALES: 'general',
  BALLOTAGE: 'balotaje',
  'SEGUNDA VUELTA': 'balotaje',
}

export const ESTADOS_MESA = {
  ESCRUTADO: true,
  'NO ESCRUTADO': false,
}

// DINE criterion published at https://resultados.gob.ar/: valid votes for PASO
// (art. 45 of Ley 26.571) and affirmative votes otherwise.
export function basePorcentaje(tipo) {
  return tipo === 'paso' ? 'votos-validos' : 'votos-positivos'
}
