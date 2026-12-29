export interface SynonymEntry {
  /** Phrases a visitor may type. */
  from: string[]
  /** Phrases that appear in the OpenAPI spec. */
  to: string[]
}

export const synonyms: SynonymEntry[] = [
  { from: ['blue', 'paralelo'], to: ['blue'] },
  { from: ['mep', 'bolsa'], to: ['bolsa'] },
  { from: ['ccl', 'contado con liqui', 'cable'], to: ['contadoconliqui'] },
  { from: ['dolar tarjeta'], to: ['turista'] },
  { from: ['usd', 'dollar', 'dolar'], to: ['dolar'] },
  { from: ['euro', 'euros'], to: ['eur'] },
  { from: ['tipo de cambio', 'exchange rate'], to: ['cotizaciones'] },
  {
    from: ['inflacion', 'ipc', 'inflation', 'precios al consumidor'],
    to: ['inflacion', 'ipc'],
  },
  {
    from: ['plazo fijo', 'plazos fijos', 'interes', 'intereses'],
    to: ['plazo fijo', 'tasas'],
  },
  { from: ['riesgo pais', 'embi', 'country risk'], to: ['riesgo pais'] },
  {
    from: ['cafci', 'fci', 'fondo comun de inversion', 'fondos comunes'],
    to: ['fci'],
  },
  { from: ['uva', 'unidad de valor adquisitivo'], to: ['uva'] },
  {
    from: ['holidays', 'holiday', 'feriado nacional', 'dia no laborable'],
    to: ['feriados'],
  },
  { from: ['desempleo', 'unemployment'], to: ['desocupacion'] },
  { from: ['sueldo', 'sueldos'], to: ['salarios'] },
  { from: ['hipoteca', 'hipotecas'], to: ['hipotecarios'] },
  { from: ['weather', 'tiempo'], to: ['clima'] },
  { from: ['money market'], to: ['mercado de dinero'] },
  { from: ['icg'], to: ['confianza gobierno'] },
  { from: ['votaciones'], to: ['actas'] },
  { from: ['pbi'], to: ['pib'] },
  { from: ['cbt', 'cba'], to: ['canastas'] },
  { from: ['health'], to: ['estado'] },
  { from: ['crypto', 'criptomonedas'], to: ['cripto'] },
  { from: ['tasa nominal anual'], to: ['tna'] },
]
