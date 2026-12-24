export const PAGINA_RIGI = 'https://www.argentina.gob.ar/economia/rigi'

export const URL_PONCHO_FALLBACK =
  'https://www.argentina.gob.ar/profiles/argentinagobar/themes/contrib/poncho/js/poncho.min.js'

/** En la página oficial el campo se llama gapiKey, pero guarda el id de la planilla. */
export const SPREADSHEET_ID_FALLBACK =
  '1eytHJrzUjIFOXI-P1Hx_wbmZiSqPxVle059Djdos6u8'

export const SHEET_DATASET_FALLBACK = 'dataset'

export const SHEET_EVALUACION_FALLBACK = 'evaluacion'

export const GAPI_KEY_FALLBACK = 'AIzaSyCq2wEEKL9-6RmX-TkW23qJsrmnFHFf5tY'

export const FUENTE =
  'Ministerio de Economía. Régimen de Incentivo para Grandes Inversiones (RIGI). Proyectos aprobados y proyectos en evaluación publicados en argentina.gob.ar.'

export const FUENTE_URL = PAGINA_RIGI

export const FRECUENCIA = 'semanal'

export const INTENTOS = 4

export const TIMEOUT_MS = 30_000

export const USER_AGENT =
  'Mozilla/5.0 (compatible; ArgentinaDatos/1.0; +https://argentinadatos.com)'

export const CLAVES_DATASET = [
  'provincia',
  'nombre',
  'compartido',
  'empresa',
  'inv-comprometida',
  'empleos-generados',
  'sector',
  'descripcion',
  'enlace',
  'empleos-generados-texto',
  'impacto',
]

export const CLAVES_EVALUACION = [
  'cantidad',
  'inversion',
  'empleos',
  'petroleo',
  'mineria',
  'energia',
  'infraestructura',
  'tecnologia',
  'siderurgia',
]
