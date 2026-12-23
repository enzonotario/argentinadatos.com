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
  1015: 'cobrosExportacionesBienes',
  1016: 'pagosImportacionesBienes',
  1017: 'servicios',
  1018: 'serviciosIngresos',
  1019: 'serviciosEgresos',
  1020: 'ingresoPrimario',
  1022: 'interesesIngresos',
  1023: 'interesesEgresos',
  1025: 'utilidadesIngresos',
  1026: 'utilidadesEgresos',
  1027: 'ingresoSecundario',
  1028: 'ingresoSecundarioIngresos',
  1029: 'ingresoSecundarioEgresos',
  2003: 'cuentaCapital',
  3014: 'cuentaFinanciera',
  3015: 'inversionDirecta',
  3016: 'inversionDirectaIngresos',
  3017: 'inversionDirectaEgresos',
  3018: 'inversionPortafolio',
  3019: 'inversionPortafolioIngresos',
  3020: 'inversionPortafolioEgresos',
  3021: 'prestamosFinancieros',
  3022: 'prestamosFinancierosIngresos',
  3023: 'prestamosFinancierosEgresos',
  3024: 'fmi',
  3025: 'fmiIngresos',
  3026: 'fmiEgresos',
  3027: 'otrosOrganismos',
  3028: 'otrosOrganismosIngresos',
  3029: 'otrosOrganismosEgresos',
  3030: 'compraVentaBilletesPrivado',
  3031: 'compraVentaBilletesIngresos',
  3032: 'compraVentaBilletesEgresos',
  3034: 'formacionActivosSectorFinanciero',
  3035: 'formacionActivosSectorPublico',
  3038: 'otrosMovimientos',
  4002: 'variacionReservas',
  4003: 'variacionContableReservas',
  4004: 'ajusteValuacion',
  69: 'pagosInteresesFmi',
  70: 'pagosInteresesOtrosOrganismos',
  71: 'otrosPagosIntereses',
  72: 'otrosPagosGobiernoNacional',
}

export const CAMPOS_ANCHO = Object.values(CAMPOS_POR_CODIGO)
