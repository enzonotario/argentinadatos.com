export const FUENTE =
  'BCRA. Indicadores Cambiarios — Mercado de cambios mensual.'

export const FUENTE_URL =
  'https://www.bcra.gob.ar/archivos/Pdfs/PublicacionesEstadisticas/informes/anexo-estadistico-mercado-cambios-balance-cambiario.xlsx'

export const API_BASE = 'https://api.bcra.gob.ar/indicadorescambiarios/v1'

export const API_MERCADO = `${API_BASE}/mercado`

export const API_SECTORES = `${API_BASE}/sectores`

export const OPENAPI_URL =
  'https://www.bcra.gob.ar/archivos/Catalogo/Content/files/json/indicadorescambiarios-v1.json'

export const MANUAL_URL =
  'https://www.bcra.gob.ar/archivos/Catalogo/Content/files/pdf/manual-desarrollador-api-sector-externo-evolucion-mercado-cambios-v1.pdf'

export const UNIDAD = 'millones de USD'

export const FRECUENCIA = 'mensual'

/** First month published by the API. */
export const PERIODO_DESDE = '200301'

/** Months to refetch on incremental runs. */
export const MESES_RECIENTES = 6

export const CONCURRENCIA = 4

export const INTENTOS = 3

export const TIMEOUT_MS = 30_000

/** Root of the market result tree. */
export const CODIGO_RESULTADO = 5000

/** Memorandum item excluded from ingresos/egresos. */
export const CODIGO_MEMORANDUM = 6000

/**
 * BCRA ingreso nodes in the /mercado tree.
 * Their amounts are already positive.
 */
export const CODIGOS_INGRESO = [1002, 1005, 1008, 1011, 2001, 3002, 3005, 3008]

/**
 * BCRA egreso nodes in the /mercado tree.
 * Their amounts are signed negative; totals are published as positive magnitudes.
 */
export const CODIGOS_EGRESO = [1003, 1006, 1009, 1012, 2002, 3003, 3006, 3009]

/**
 * Net leaves under resultado that are not split into ingreso/egreso nodes.
 * Positive amounts count as ingresos; negative amounts count as egresos.
 */
export const CODIGOS_NETO = [3010, 3011, 3012, 3013, 4000]

/** Top-level sector tree roots published on /sectores. */
export const CODIGOS_SECTOR_RAIZ = [70, 1000, 2000, 3000]

/**
 * Wide monthly fields for the main mercado-cambios endpoint.
 * Always map by BCRA code, never by description.
 */
export const CAMPOS_POR_CODIGO = {
  5000: 'resultado',
  1000: 'cuentaCorriente',
  1001: 'bienes',
  1002: 'cobrosExportacionesBienes',
  1003: 'pagosImportacionesBienes',
  1004: 'servicios',
  1005: 'serviciosIngresos',
  1006: 'serviciosEgresos',
  1007: 'ingresoPrimario',
  1008: 'ingresoPrimarioIngresos',
  1009: 'ingresoPrimarioEgresos',
  1010: 'ingresoSecundario',
  1011: 'ingresoSecundarioIngresos',
  1012: 'ingresoSecundarioEgresos',
  2000: 'cuentaCapital',
  2001: 'cuentaCapitalIngresos',
  2002: 'cuentaCapitalEgresos',
  3000: 'cuentaFinanciera',
  3001: 'inversionDirectaPortafolio',
  3002: 'inversionDirectaPortafolioIngresos',
  3003: 'inversionDirectaPortafolioEgresos',
  3004: 'prestamosFinancieros',
  3005: 'prestamosFinancierosIngresos',
  3006: 'prestamosFinancierosEgresos',
  3007: 'compraVentaBilletes',
  3008: 'compraVentaBilletesIngresos',
  3009: 'compraVentaBilletesEgresos',
  3010: 'canjes',
  3011: 'titulosValoresEntidades',
  3012: 'suscripcionPrimaria',
  3013: 'otrosMovimientosFinancieros',
  4000: 'noInformado',
  6000: 'memorandumTarjetas',
}

export const CAMPOS_ANCHO = Object.values(CAMPOS_POR_CODIGO)

/**
 * Sector codes 1-29 matched against the BCRA annex sheet
 * "Datos Mercado de Cambios" using September 2026 net amounts.
 * Code 0 is the sum of 1-29 and equals the market result.
 * GET /sectores/maestro currently returns ERR002.
 */
export const SECTORES = {
  0: 'Total',
  1: 'Agricultura, Ganadería y Otras Actividades Primarias',
  2: 'Agua',
  3: 'Alimentos, Bebidas y Tabaco',
  4: 'Comercio',
  5: 'Comunicaciones',
  6: 'Construcción',
  7: 'Electricidad (Generación, Transporte, Distribución)',
  8: 'Entidades financieras y cambiarias',
  9: 'Entretenimiento',
  10: 'Gas (Extracción, Transporte, Distribución)',
  11: 'Gastronomía',
  12: 'Industria Automotriz',
  13: 'Industria de Papel, Ediciones e Impresiones',
  14: 'Industria Química, Caucho y Plástico',
  15: 'Industria Textil y Curtidos',
  16: 'Informática',
  17: 'Maquinarias y Equipos',
  18: 'Metales Comunes y Elaboración',
  19: 'Minería',
  20: 'Oleaginosos y Cerealeros',
  21: 'Otros Industria Manufacturera',
  22: 'Otros Sector Privado no Financiero',
  23: 'Petróleo',
  24: 'Productos Minerales no Metálicos (Cementos, Cerámicos y Otros)',
  25: 'Sector Público',
  26: 'Seguros',
  27: 'Transporte',
  28: 'Turismo y Hotelería',
  29: 'Personas Humanas',
}

export const SECTORES_FUENTE =
  'Nombres tomados del Anexo estadístico del BCRA (hoja Datos Mercado de Cambios) y cruzados con los montos netos de septiembre 2026 de GET /sectores. El maestro /sectores/maestro responde ERR002.'
