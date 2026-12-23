export const API_BASE = 'https://api.cammesa.com/demanda-svc'

export const API_REGIONES = `${API_BASE}/demanda/RegionesDemanda`

export const API_DEMANDA_FECHA = `${API_BASE}/demanda/ObtieneDemandaYTemperaturaRegionByFecha`

export const API_GENERACION = `${API_BASE}/generacion/ObtieneGeneracioEnergiaPorRegion`

export const FUENTE =
  'CAMMESA. Demanda, temperatura y generación del SADI (API pública demanda-svc).'

export const FUENTE_URL = 'https://cammesaweb.cammesa.com/'

export const API_DOCS_URL = 'https://cammesa.apidocs.ar/openapi.json'

export const OPENAPI_CAMMESA_URL = 'https://cammesaweb.cammesa.com/'

export const ID_SADI = 1002

/** Large interconnected regions, plus SADI total, published on /demanda. */
export const IDS_REGIONES_GRANDES = [
  418, 419, 426, 422, 111, 417, 420, 425, 429,
]

export const IDS_DEMANDA_PRINCIPAL = [ID_SADI, ...IDS_REGIONES_GRANDES]

export const IDS_GENERACION = [ID_SADI, ...IDS_REGIONES_GRANDES]

export const IDS_DISTRIBUIDORAS = [1077, 1078, 1943]

export const CONCURRENCIA = 4

export const INTENTOS = 5

export const TIMEOUT_MS = 30_000

/** Days to inspect for missing demand rows on incremental runs. */
export const DIAS_RECIENTES = 7

/** A 5-minute day has 288 samples; 280 allows a short CAMMESA gap. */
export const MUESTRAS_DIA_COMPLETO = 280

export const INTERVALO_MINUTOS = 5

export const LIMITE_ARCHIVO_BYTES = 5 * 1024 * 1024

export const DIR_RAW_GENERACION = 'datos/v1/energia/_raw/generacion'

export const ARCHIVO_RAW_DEMANDA_BACKFILL =
  'datos/v1/energia/_raw/demanda-backfill.json'

export const UNIDAD_DEMANDA = 'MW'

export const UNIDAD_ENERGIA = 'GWh'

export const UNIDAD_TEMPERATURA = '°C'

export const FRECUENCIA = 'diaria'

export const FUENTES_GENERACION = [
  { origen: 'hidraulico', destino: 'hidraulica' },
  { origen: 'termico', destino: 'termica' },
  { origen: 'nuclear', destino: 'nuclear' },
  { origen: 'renovable', destino: 'renovable' },
  { origen: 'importacion', destino: 'importacion' },
]

export const NOTAS_META = [
  'CAMMESA only keeps a short rolling window of demand history (about 6–12 months). This series is built and stored by ArgentinaDatos from daily snapshots.',
  'Generation history starts on the first day ArgentinaDatos captured the intraday 5-minute feed. CAMMESA publishes generation for the current day only.',
  "Each scheduled run merges today's generation points by timestamp, then recomputes that day's aggregates. The last ~20 minutes of a day may be missing if the 23:40 ART capture is the last successful run.",
  'completo is true when a generation day has at least 280 five-minute samples.',
  'Region id 425 is published once as Provincia de Buenos Aires; CAMMESA lists the same id twice.',
  'Demand energy (GWh) is sum(MW × 5 min) / 60 / 1000 over samples whose timestamp falls on that calendar day in Argentina (UTC−3). The closing midnight sample belongs to the next day.',
  'Temperature is reported by CAMMESA about every 15 minutes; daily min/mean/max use the available samples. Null means no temperature sample that day.',
  'Tierra del Fuego (id 23) is listed by CAMMESA but currently returns an empty demand series, so it appears in /regiones and not in /demanda.',
]
