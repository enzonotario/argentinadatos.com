/**
 * Catálogo curado de series monetarias del BCRA (Estadísticas Monetarias v4.0).
 * Agregar una serie = una entrada aquí (id estable de idVariable).
 */
export const FUENTE = 'BCRA. Estadísticas Monetarias v4.0'
export const FUENTE_URL =
  'https://www.bcra.gob.ar/PublicacionesEstadisticas/Principales_variables.asp'
export const API_BASE = 'https://api.bcra.gob.ar/estadisticas/v4.0/Monetarias'

/** Días a reconsultar en series diarias (revisiones recientes del BCRA). */
export const DIAS_RECIENTES = 45

/** Meses a reconsultar en series mensuales. */
export const MESES_RECIENTES = 4

export const CONCURRENCIA = 3

/**
 * @typedef {object} SerieCurada
 * @property {string} slug
 * @property {number} id idVariable BCRA
 * @property {string} descripcion
 * @property {string} categoria
 * @property {'tipo-de-cambio'|'depositos'|'prestamos'|'tasas-activas'} grupo
 * @property {string} unidad
 * @property {string} moneda ML | ME | MEyML
 * @property {'D'|'M'} periodicidad
 * @property {string} desde primerFechaInformada conocida (YYYY-MM-DD)
 */

/** @type {SerieCurada[]} */
export const SERIES = [
  // A. Bandas cambiarias / FX
  {
    slug: 'tipo-cambio-mayorista',
    id: 5,
    descripcion: 'Tipo de cambio mayorista de referencia',
    categoria: 'Principales Variables',
    grupo: 'tipo-de-cambio',
    unidad: 'Pesos argentinos por dólar estadounidense',
    moneda: 'ML',
    periodicidad: 'D',
    desde: '2002-03-04',
  },
  {
    slug: 'tipo-cambio-minorista',
    id: 4,
    descripcion: 'Tipo de cambio minorista (promedio vendedor)',
    categoria: 'Principales Variables',
    grupo: 'tipo-de-cambio',
    unidad: 'Pesos argentinos por dólar estadounidense',
    moneda: 'ML',
    periodicidad: 'D',
    desde: '2010-06-01',
  },
  {
    slug: 'banda-inferior',
    id: 1187,
    descripcion: 'Régimen de bandas cambiarias. Límite inferior',
    categoria: 'Principales Variables',
    grupo: 'tipo-de-cambio',
    unidad: 'Pesos argentinos por dólar estadounidense',
    moneda: 'ML',
    periodicidad: 'D',
    desde: '2025-04-14',
  },
  {
    slug: 'banda-superior',
    id: 1188,
    descripcion: 'Régimen de bandas cambiarias. Límite superior',
    categoria: 'Principales Variables',
    grupo: 'tipo-de-cambio',
    unidad: 'Pesos argentinos por dólar estadounidense',
    moneda: 'ML',
    periodicidad: 'D',
    desde: '2025-04-14',
  },

  // B. Depósitos sector privado
  {
    slug: 'depositos-privados-pesos',
    id: 1526,
    descripcion: 'Depósitos totales del sector privado',
    categoria: 'Depósitos por cuenta',
    grupo: 'depositos',
    unidad: 'En millones de ARS',
    moneda: 'ML',
    periodicidad: 'D',
    desde: '1999-12-30',
  },
  {
    slug: 'depositos-privados-usd',
    id: 1564,
    descripcion:
      'Depósitos totales de efectivo del sector privado no financiero',
    categoria: 'Depósitos por cuenta',
    grupo: 'depositos',
    unidad: 'En millones de USD',
    moneda: 'ME',
    periodicidad: 'D',
    desde: '1999-12-30',
  },
  {
    slug: 'depositos-cuentas-corrientes-pesos',
    id: 1528,
    descripcion: 'Cuentas corriente del sector privado no financiero',
    categoria: 'Depósitos por cuenta',
    grupo: 'depositos',
    unidad: 'En millones de ARS',
    moneda: 'ML',
    periodicidad: 'D',
    desde: '1996-01-02',
  },
  {
    slug: 'depositos-cajas-ahorro-pesos',
    id: 1532,
    descripcion: 'Cajas de ahorro del sector privado no financiero',
    categoria: 'Depósitos por cuenta',
    grupo: 'depositos',
    unidad: 'En millones de ARS',
    moneda: 'ML',
    periodicidad: 'D',
    desde: '1999-12-30',
  },
  {
    slug: 'depositos-plazo-fijo-pesos',
    id: 1534,
    descripcion: 'Plazo fijo del sector privado no financiero',
    categoria: 'Depósitos por cuenta',
    grupo: 'depositos',
    unidad: 'En millones de ARS',
    moneda: 'ML',
    periodicidad: 'D',
    desde: '1999-12-30',
  },
  {
    slug: 'depositos-plazo-fijo-tradicional-pesos',
    id: 96,
    descripcion:
      'Depósitos a plazo no ajustables por CER/UVAS del sector privado no financiero',
    categoria: 'Series.xlsm',
    grupo: 'depositos',
    unidad: 'En millones de ARS',
    moneda: 'ML',
    periodicidad: 'D',
    desde: '2002-12-31',
  },
  {
    slug: 'depositos-plazo-fijo-uva-pesos',
    id: 97,
    descripcion:
      'Depósitos a plazo ajustables por CER/UVAS del sector privado no financiero',
    categoria: 'Series.xlsm',
    grupo: 'depositos',
    unidad: 'En millones de ARS',
    moneda: 'ML',
    periodicidad: 'D',
    desde: '2003-01-31',
  },
  {
    slug: 'depositos-cuentas-corrientes-usd',
    id: 1565,
    descripcion: 'Cuentas corriente del sector privado no financiero',
    categoria: 'Depósitos por cuenta',
    grupo: 'depositos',
    unidad: 'En millones de USD',
    moneda: 'ME',
    periodicidad: 'D',
    desde: '1999-12-30',
  },
  {
    slug: 'depositos-cajas-ahorro-usd',
    id: 1569,
    descripcion: 'Cajas de ahorro del sector privado no financiero',
    categoria: 'Depósitos por cuenta',
    grupo: 'depositos',
    unidad: 'En millones de USD',
    moneda: 'ME',
    periodicidad: 'D',
    desde: '1999-12-30',
  },
  {
    slug: 'depositos-plazo-fijo-usd',
    id: 1571,
    descripcion: 'Plazo fijo del sector privado no financiero',
    categoria: 'Depósitos por cuenta',
    grupo: 'depositos',
    unidad: 'En millones de USD',
    moneda: 'ME',
    periodicidad: 'D',
    desde: '1999-12-30',
  },

  // C. Préstamos sector privado
  {
    slug: 'prestamos-privados-pesos',
    id: 1341,
    descripcion: 'Total de préstamos otorgados al sector privado',
    categoria: 'Préstamos por línea',
    grupo: 'prestamos',
    unidad: 'En millones de ARS',
    moneda: 'ML',
    periodicidad: 'D',
    desde: '1999-12-30',
  },
  {
    slug: 'prestamos-privados-usd',
    id: 1355,
    descripcion: 'Total de préstamos otorgados al sector privado',
    categoria: 'Préstamos por línea',
    grupo: 'prestamos',
    unidad: 'En millones de USD',
    moneda: 'ME',
    periodicidad: 'D',
    desde: '1999-12-30',
  },
  {
    slug: 'prestamos-adelantos-pesos',
    id: 1343,
    descripcion: 'Adelantos en cuenta corriente otorgados al sector privado',
    categoria: 'Préstamos por línea',
    grupo: 'prestamos',
    unidad: 'En millones de ARS',
    moneda: 'ML',
    periodicidad: 'D',
    desde: '1996-04-01',
  },
  {
    slug: 'prestamos-documentos-pesos',
    id: 1345,
    descripcion: 'Documentos a sola firma otorgados al sector privado',
    categoria: 'Préstamos por línea',
    grupo: 'prestamos',
    unidad: 'En millones de ARS',
    moneda: 'ML',
    periodicidad: 'D',
    desde: '1996-04-01',
  },
  {
    slug: 'prestamos-descuento-documentos-pesos',
    id: 1346,
    descripcion: 'Descuento de documentos al sector privado',
    categoria: 'Préstamos por línea',
    grupo: 'prestamos',
    unidad: 'En millones de ARS',
    moneda: 'ML',
    periodicidad: 'D',
    desde: '1999-12-30',
  },
  {
    slug: 'prestamos-hipotecarios-pesos',
    id: 1348,
    descripcion: 'Préstamos hipotecarios otorgados al sector privado',
    categoria: 'Préstamos por línea',
    grupo: 'prestamos',
    unidad: 'En millones de ARS',
    moneda: 'ML',
    periodicidad: 'D',
    desde: '1996-04-01',
  },
  {
    slug: 'prestamos-prendarios-pesos',
    id: 1349,
    descripcion: 'Préstamos prendarios otorgados al sector privado',
    categoria: 'Préstamos por línea',
    grupo: 'prestamos',
    unidad: 'En millones de ARS',
    moneda: 'ML',
    periodicidad: 'D',
    desde: '1996-04-01',
  },
  {
    slug: 'prestamos-personales-pesos',
    id: 1350,
    descripcion: 'Préstamos personales otorgados al sector privado',
    categoria: 'Préstamos por línea',
    grupo: 'prestamos',
    unidad: 'En millones de ARS',
    moneda: 'ML',
    periodicidad: 'D',
    desde: '1999-12-30',
  },
  {
    slug: 'prestamos-tarjetas-pesos',
    id: 1351,
    descripcion:
      'Financiaciones mediante tarjetas de crédito al sector privado',
    categoria: 'Préstamos por línea',
    grupo: 'prestamos',
    unidad: 'En millones de ARS',
    moneda: 'ML',
    periodicidad: 'D',
    desde: '1999-12-30',
  },
  {
    slug: 'prestamos-otros-pesos',
    id: 1353,
    descripcion:
      'Otros préstamos otorgados al sector privado (excluye adelantos, documentos, personales, hipotecarios, prendarios y tarjetas de crédito)',
    categoria: 'Préstamos por línea',
    grupo: 'prestamos',
    unidad: 'En millones de ARS',
    moneda: 'ML',
    periodicidad: 'D',
    desde: '1999-12-30',
  },
  {
    slug: 'prestamos-efectivo-pesos',
    id: 1342,
    descripcion: 'Total de préstamos de efectivo otorgados al sector privado',
    categoria: 'Préstamos por línea',
    grupo: 'prestamos',
    unidad: 'En millones de ARS',
    moneda: 'ML',
    periodicidad: 'D',
    desde: '1996-04-01',
  },

  // D. Tasas activas por línea
  {
    slug: 'tasa-adelantos-empresas',
    id: 145,
    descripcion:
      'Tasa de interés de adelantos en cuenta corriente, con acuerdo de 1 a 7 días y de 10 millones o más, a empresas del sector privado',
    categoria: 'Series.xlsm',
    grupo: 'tasas-activas',
    unidad: '% TNA',
    moneda: 'ML',
    periodicidad: 'D',
    desde: '2009-01-02',
  },
  {
    slug: 'tasa-personales',
    id: 14,
    descripcion: 'Tasa de interés de préstamos personales',
    categoria: 'Principales Variables',
    grupo: 'tasas-activas',
    unidad: '% TNA',
    moneda: 'ML',
    periodicidad: 'D',
    desde: '2010-07-01',
  },
  {
    slug: 'tasa-baibar',
    id: 146,
    descripcion: 'Tasa de interés de préstamos entre bancos privados (BAIBAR)',
    categoria: 'Series.xlsm',
    grupo: 'tasas-activas',
    unidad: '% TNA',
    moneda: 'ML',
    periodicidad: 'D',
    desde: '2003-01-02',
  },
  {
    slug: 'tasa-adelantos',
    id: 1199,
    descripcion: 'Tasa de interés de adelantos en cuenta corriente a tasa fija',
    categoria: 'Informe Monetario Diario',
    grupo: 'tasas-activas',
    unidad: '% TNA',
    moneda: 'ML',
    periodicidad: 'M',
    desde: '1990-01-31',
  },
  {
    slug: 'tasa-documentos',
    id: 1216,
    descripcion: 'Tasa de interés de documentos a sola firma a tasa fija',
    categoria: 'Informe Monetario Diario',
    grupo: 'tasas-activas',
    unidad: '% TNA',
    moneda: 'ML',
    periodicidad: 'M',
    desde: '1993-06-30',
  },
  {
    slug: 'tasa-hipotecarios',
    id: 1217,
    descripcion: 'Tasa de interés de préstamos hipotecarios a tasa fija',
    categoria: 'Informe Monetario Diario',
    grupo: 'tasas-activas',
    unidad: '% TNA',
    moneda: 'ML',
    periodicidad: 'M',
    desde: '1993-06-30',
  },
  {
    slug: 'tasa-hipotecarios-uva',
    id: 1240,
    descripcion: 'Tasa de interés de préstamos hipotecarios de UVA',
    categoria: 'Informe Monetario Diario',
    grupo: 'tasas-activas',
    unidad: '% TNA',
    moneda: 'ML',
    periodicidad: 'M',
    desde: '2016-05-31',
  },
  {
    slug: 'tasa-prendarios',
    id: 1218,
    descripcion: 'Tasa de interés de préstamos prendarios a tasa fija',
    categoria: 'Informe Monetario Diario',
    grupo: 'tasas-activas',
    unidad: '% TNA',
    moneda: 'ML',
    periodicidad: 'M',
    desde: '1993-06-30',
  },
  {
    slug: 'tasa-personales-fija',
    id: 1219,
    descripcion: 'Tasa de interés de préstamos personales a tasa fija',
    categoria: 'Informe Monetario Diario',
    grupo: 'tasas-activas',
    unidad: '% TNA',
    moneda: 'ML',
    periodicidad: 'M',
    desde: '2002-01-31',
  },
  {
    slug: 'tasa-tarjetas',
    id: 1215,
    descripcion: 'Tasa de interés de financiaciones con tarjetas de crédito',
    categoria: 'Informe Monetario Diario',
    grupo: 'tasas-activas',
    unidad: '% TNA',
    moneda: 'ML',
    periodicidad: 'M',
    desde: '2002-01-31',
  },
]

export const SLUGS = SERIES.map(serie => serie.slug)

export function seriePorSlug(slug) {
  return SERIES.find(serie => serie.slug === slug) || null
}
