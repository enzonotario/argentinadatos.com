export const FUENTE =
  'BCRA. Indicadores Cambiarios — Balance cambiario mensual.'

export const FUENTE_URL =
  'https://www.bcra.gob.ar/Pdfs/PublicacionesEstadisticas/Serieshistoricas/SeriehistoricaBalanceCambiario.pdf'

export const API_BASE =
  'https://api.bcra.gob.ar/indicadorescambiarios/v1/balance'

export const OPENAPI_URL =
  'https://www.bcra.gob.ar/archivos/Catalogo/Content/files/json/indicadorescambiarios-v1.json'

export const UNIDAD = 'millones de USD'

export const FRECUENCIA = 'mensual'

/** Primer mes con datos publicados en la API. */
export const PERIODO_DESDE = '200301'

/** Meses a reconsultar en corridas incrementales. */
export const MESES_RECIENTES = 6

export const CONCURRENCIA = 4

export const INTENTOS = 3

export const TIMEOUT_MS = 30_000

/**
 * Códigos BCRA → campos anchos del endpoint principal.
 * Mapear siempre por código, nunca por descripción.
 */
export const CAMPOS_POR_CODIGO = {
  1013: 'cuentaCorriente',
  1014: 'bienes',
  1017: 'servicios',
  1020: 'ingresoPrimario',
  1027: 'ingresoSecundario',
  2003: 'cuentaCapital',
  3014: 'cuentaFinanciera',
  3015: 'inversionDirecta',
  3018: 'inversionPortafolio',
  3021: 'prestamosFinancieros',
  3024: 'fmi',
  3027: 'otrosOrganismos',
  3030: 'compraVentaBilletesPrivado',
  3034: 'formacionActivosSectorFinanciero',
  3035: 'formacionActivosSectorPublico',
  3038: 'otrosMovimientos',
  4002: 'variacionReservas',
  4003: 'variacionContableReservas',
  4004: 'ajusteValuacion',
}

export const CAMPOS_ANCHO = Object.values(CAMPOS_POR_CODIGO)
