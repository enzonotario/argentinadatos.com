export const SITIO_BASE = 'https://www.aic.gob.ar/sitio'

export const URL_EMBALSES = `${SITIO_BASE}/embalses`

export const URL_CAUDALES = `${SITIO_BASE}/caudales`

export const FUENTE =
  'AIC. Autoridad Interjurisdiccional de las Cuencas de los ríos Limay, Neuquén y Negro. Niveles, caudales y erogaciones programadas de los embalses del Comahue.'

export const FUENTE_URL = 'https://www.aic.gob.ar/sitio/embalses'

export const CAUDALES_URL = 'https://www.aic.gob.ar/sitio/caudales'

export const CONCURRENCIA = 2

export const INTENTOS = 4

export const TIMEOUT_MS = 30_000

export const UNIDAD_NIVEL = 'msnm'

export const UNIDAD_CAUDAL = 'm³/s'

export const FRECUENCIA = 'diaria'

/** Browser-like UA; AIC is ASP.NET WebForms and may reject empty agents. */
export const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

/**
 * Known Comahue reservoirs. River, slug and coordinates are fallbacks when the
 * list page omits them; detail URLs are always parsed from the live list.
 * @type {Array<{
 *   aicId: number,
 *   id: string,
 *   nombre: string,
 *   rio: 'Limay'|'Neuquén',
 *   lat: number,
 *   lon: number,
 * }>}
 */
export const EMBALSES = [
  {
    aicId: 3,
    id: 'alicura',
    nombre: 'Alicurá',
    rio: 'Limay',
    lat: -40.583238,
    lon: -70.746952,
  },
  {
    aicId: 6,
    id: 'piedra-del-aguila',
    nombre: 'Piedra del Águila',
    rio: 'Limay',
    lat: -40.187944,
    lon: -70.00535,
  },
  {
    aicId: 7,
    id: 'pichi-picun-leufu',
    nombre: 'Pichi Picún Leufú',
    rio: 'Limay',
    lat: -40.011485,
    lon: -69.994364,
  },
  {
    aicId: 8,
    id: 'el-chocon',
    nombre: 'El Chocón',
    rio: 'Limay',
    lat: -39.265062,
    lon: -68.756877,
  },
  {
    aicId: 9,
    id: 'arroyito',
    nombre: 'Arroyito',
    rio: 'Limay',
    lat: -39.101487,
    lon: -68.588993,
  },
  {
    aicId: 12,
    id: 'portezuelo-grande',
    nombre: 'Portezuelo Grande',
    rio: 'Neuquén',
    lat: -38.444499,
    lon: -68.940866,
  },
  {
    aicId: 14,
    id: 'los-barreales',
    nombre: 'Los Barreales',
    rio: 'Neuquén',
    lat: -38.544051,
    lon: -68.60687,
  },
  {
    aicId: 15,
    id: 'mari-menuco',
    nombre: 'Mari Menuco',
    rio: 'Neuquén',
    lat: -38.581398,
    lon: -68.489668,
  },
  {
    aicId: 17,
    id: 'el-chanar',
    nombre: 'El Chañar',
    rio: 'Neuquén',
    lat: -38.597831,
    lon: -68.390352,
  },
]

export const EMBALSES_POR_ID_AIC = new Map(
  EMBALSES.map(item => [item.aicId, item]),
)

export const EMBALSES_POR_SLUG = new Map(EMBALSES.map(item => [item.id, item]))

export const FILAS_CAUDALES_PROGRAMADOS = [
  { id: 'portezuelo-grande', nombre: 'Portezuelo Grande' },
  { id: 'el-chanar', nombre: 'El Chañar' },
  { id: 'pichi-picun-leufu', nombre: 'Pichi Picún Leufú' },
  { id: 'arroyito', nombre: 'Arroyito' },
  { id: 'el-chanar-arroyito', nombre: 'El Chañar + Arroyito' },
]

export const NOTAS_META = [
  'AIC publishes only the current snapshot of reservoir levels and flows. ArgentinaDatos stores each capture and keeps one daily row per reservoir (the last capture of the ART calendar day wins).',
  'The daily series starts on the first day ArgentinaDatos captured the AIC pages; AIC does not publish a downloadable history on these pages.',
  'AIC reports reservoir level in metres above sea level (msnm). It does not publish stored volume on these pages.',
  'Some reservoirs omit normal operating levels. posicionNormal then uses nivelMinimoExtraordinario and nivelMaximo, and posicionBase is "extraordinario". estado is null unless both normal bounds exist or a single available normal bound already places the level outside the band.',
  'Programmed outflows are daily mean m³/s maxima and minima informed by concessionaires. The first column is the latest reported outflow, not a programmed day.',
]

export const RECURSOS_EMBALSES = {
  snapshot: '/v1/energia/embalses',
  serie: '/v1/energia/embalses/serie',
  caudalesProgramados: '/v1/energia/embalses/caudales-programados',
  meta: '/v1/energia/embalses/meta',
}
