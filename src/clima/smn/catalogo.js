export const ZIP_BASE = 'https://ssl.smn.gob.ar/dpd/zipopendata.php'

export const URL_ESTADO_TIEMPO = `${ZIP_BASE}?dato=tiepre`

export const URL_PRONOSTICO = `${ZIP_BASE}?dato=pron5d`

export const URL_ESTACIONES = `${ZIP_BASE}?dato=estaciones`

export const URL_REGTEMP = `${ZIP_BASE}?dato=regtemp`

export const FUENTE =
  'SMN. Servicio Meteorológico Nacional. Datos abiertos de estaciones, estado del tiempo, pronóstico a 5 días y registro diario de temperaturas.'

export const FUENTE_URL = 'https://www.smn.gob.ar/descarga-de-datos'

export const INTENTOS = 4

export const TIMEOUT_MS = 45_000

export const FRECUENCIA = 'cada 3 horas'

export const USER_AGENT =
  'Mozilla/5.0 (compatible; ArgentinaDatos/1.0; +https://argentinadatos.com)'

export const RECURSOS = {
  estadoTiempo: '/v1/clima/estado-tiempo',
  pronostico: '/v1/clima/pronostico',
  estaciones: '/v1/clima/estaciones',
  temperaturas: '/v1/clima/temperaturas',
  meta: '/v1/clima/meta',
}

export const UNIDADES = {
  temperatura: '°C',
  humedad: '%',
  presion: 'hPa',
  visibilidad: 'km',
  vientoVelocidad: 'km/h',
  precipitacion: 'mm',
  altitud: 'm',
}

export const NOTAS_META = [
  'The SMN JSON APIs at ws.smn.gob.ar and ws1.smn.gob.ar are not used. ArgentinaDatos downloads the official open-data ZIP files, which need no token.',
  'Current weather comes from dato=tiepre (estado_tiempoYYYYMMDD.txt, latin1). Forecast comes from dato=pron5d (numeric model, 3-hour steps). Station coordinates come from dato=estaciones. Daily max/min come from dato=regtemp (rolling 365 days); ArgentinaDatos upserts those rows so history can grow past the SMN window.',
  'Station names differ across SMN products (Azul vs AZUL AERO vs AZUL_AERO). slug is assigned from the station catalog when the names match; otherwise it is derived from the published name.',
  'sensacionTermica is null when SMN reports "No se calcula". vientoVelocidad is 0 when the observation is Calma. Forecast vientoDireccion is meteorological degrees.',
  'Skipped datasets: datohorario (yesterday hourly dump; current weather already covers the latest observation) and observaciones (yesterday max/min, a one-day subset of regtemp).',
]

/**
 * Display names for catalog provinces. Keys are accent-stripped uppercase.
 * @type {Record<string, string>}
 */
export const PROVINCIAS = {
  ANTARTIDA: 'Antártida',
  'BUENOS AIRES': 'Buenos Aires',
  'CAPITAL FEDERAL': 'Ciudad Autónoma de Buenos Aires',
  CATAMARCA: 'Catamarca',
  CHACO: 'Chaco',
  CHUBUT: 'Chubut',
  CORDOBA: 'Córdoba',
  CORRIENTES: 'Corrientes',
  'ENTRE RIOS': 'Entre Ríos',
  FORMOSA: 'Formosa',
  JUJUY: 'Jujuy',
  'LA PAMPA': 'La Pampa',
  'LA RIOJA': 'La Rioja',
  MENDOZA: 'Mendoza',
  MISIONES: 'Misiones',
  NEUQUEN: 'Neuquén',
  'RIO NEGRO': 'Río Negro',
  SALTA: 'Salta',
  'SAN JUAN': 'San Juan',
  'SAN LUIS': 'San Luis',
  'SANTA CRUZ': 'Santa Cruz',
  'SANTA FE': 'Santa Fe',
  'SANTIAGO DEL ESTERO': 'Santiago del Estero',
  'TIERRA DEL FUEGO': 'Tierra del Fuego',
  TUCUMAN: 'Tucumán',
}

/**
 * Observation / forecast names that do not reduce to the catalog key after
 * stripping AERO and punctuation. Keys and values are claveEstacion() forms.
 * @type {Record<string, string>}
 */
export const ALIAS_ESTACION = {
  'aeroparque buenos aires': 'aeroparque',
  'buenos aires': 'buenos aires observatorio',
  'pcia roque saenz pena': 'presidencia roque saenz pena',
  'esc aviacion militar': 'escuela de aviacion militar',
  'pilar obs': 'pilar observatorio',
  'villa maria del rio seco': 'villa de maria del rio seco',
  'jujuy universidad nacional': 'jujuy u n',
  'base carlini': 'base carlini ex jubany',
  mercedes: 'mercedes ctes',
  'la quiaca': 'la quiaca observatorio',
  'la quiaca obs': 'la quiaca observatorio',
  'santa rosa del conlara': 'santa rosa de conlara',
}
