import axios from 'axios'
import pdf from 'pdf-parse/lib/pdf-parse.js'
import { porcentajeADecimal } from '@/finanzas/compartido/utils/tasas.js'
import { logGrupo, logError, logMensaje } from '@/log.js'

export const URL_BANCO_PROVINCIA_INVERTI =
  'https://www.bancoprovincia.com.ar/inverti'

export const URL_BANCO_PROVINCIA_INVERTI_CMS =
  'https://www.bancoprovincia.com.ar/gateway/webback/paginas/inverti'

/** Fallback si el CMS no expone el link. */
export const URL_BANCO_PROVINCIA_PLAZO_FIJO_PDF_FALLBACK =
  'https://www.bancoprovincia.com.ar/CDN/Get/plazo_fijo_tasas_vigentes'

export const LOGO_BANCO_PROVINCIA =
  'https://www.bancoprovincia.com.ar/CDN/Get/logo_2021.svg'

const log = logGrupo({
  fuente: 'extraerBancoProvinciaPlazoFijo',
  tipo: 'plazoFijo',
})

/**
 * @param {string} texto
 * @returns {number|null}
 */
function parsearPorcentaje(texto) {
  if (texto == null || texto === '') return null
  return porcentajeADecimal(String(texto).replace(',', '.').replace('%', ''))
}

/**
 * Resuelve el PDF de "Tasas vigentes" desde el CMS de /inverti.
 * @param {string} payload
 * @returns {string|null}
 */
export function resolverUrlPdfProvinciaPlazoFijo(payload) {
  if (!payload || typeof payload !== 'string') return null

  const match = payload.match(
    /(?:https?:\/\/(?:www\.)?bancoprovincia\.com\.ar)?\/CDN\/Get\/plazo_fijo_tasas_vigentes/i,
  )
  if (!match) return null

  if (match[0].startsWith('http')) return match[0]
  return `https://www.bancoprovincia.com.ar${match[0]}`
}

/**
 * Filas "de N a M días TNA% TEA%" / "de N días a más" / "De N días o más".
 * @param {string} bloque
 * @returns {Array<{ plazoMinDias: number, plazoMaxDias: number|null, tna: number, tea: number|null }>}
 */
export function parsearFilasPlazoTnaTeaProvincia(bloque) {
  if (!bloque) return []

  /** @type {Array<{ plazoMinDias: number, plazoMaxDias: number|null, tna: number, tea: number|null }>} */
  const filas = []
  const texto = String(bloque).replace(/\s+/g, ' ')

  const rango =
    /de\s+(\d+)\s+a\s+(\d+)\s+d[ií]as\s*([\d]+(?:[.,]\d+)?)\s*%\s*([\d]+(?:[.,]\d+)?)\s*%/gi
  let match
  while ((match = rango.exec(texto)) !== null) {
    const tna = parsearPorcentaje(match[3])
    const tea = parsearPorcentaje(match[4])
    if (tna == null) continue
    filas.push({
      plazoMinDias: Number.parseInt(match[1], 10),
      plazoMaxDias: Number.parseInt(match[2], 10),
      tna,
      tea,
    })
  }

  const aMas =
    /de\s+(\d+)\s+d[ií]as\s+a\s+m[aá]s\s*([\d]+(?:[.,]\d+)?)\s*%\s*([\d]+(?:[.,]\d+)?)\s*%/gi
  while ((match = aMas.exec(texto)) !== null) {
    const tna = parsearPorcentaje(match[2])
    const tea = parsearPorcentaje(match[3])
    if (tna == null) continue
    const plazo = Number.parseInt(match[1], 10)
    filas.push({
      plazoMinDias: plazo,
      plazoMaxDias: plazo,
      tna,
      tea,
    })
  }

  const oMas =
    /de\s+(\d+)\s+d[ií]as\s+o\s+m[aá]s\s*([\d]+(?:[.,]\d+)?)\s*%\s*([\d]+(?:[.,]\d+)?)\s*%/gi
  while ((match = oMas.exec(texto)) !== null) {
    const tna = parsearPorcentaje(match[2])
    const tea = parsearPorcentaje(match[3])
    if (tna == null) continue
    const plazo = Number.parseInt(match[1], 10)
    filas.push({
      plazoMinDias: plazo,
      // CT columna 1 año espera 365/365; el PDF usa "360 días o más".
      plazoMaxDias: plazo >= 360 ? 365 : plazo,
      tna,
      tea,
    })
  }

  return filas
}

/**
 * @param {string} textoPdf
 * @param {RegExp} inicio
 * @param {RegExp} [fin]
 */
function bloqueEntre(textoPdf, inicio, fin) {
  const texto = String(textoPdf)
  const idx = texto.search(inicio)
  if (idx < 0) return ''
  const resto = texto.slice(idx)
  if (!fin) return resto
  const corte = resto.search(fin)
  return corte > 0 ? resto.slice(0, corte) : resto
}

/**
 * Digital BIP/TAS — Persona Humana (canal online).
 * @param {string} textoPdf
 */
export function parsearProvinciaPlazoFijoDigitalPesos(textoPdf) {
  const bloque = bloqueEntre(
    textoPdf,
    /Dep[oó]sito a Plazo Fijo Digital\s*-\s*BIP\s*\/\s*TAS\s*-\s*Persona Humana/i,
    /Dep[oó]sito a Plazo Fijo Digital\s*-\s*BIP\s*\/\s*TAS\s*-\s*Persona Jur[ií]dica|Dep[oó]sito a Plazo Fijo Digital\s*-\s*ATM|Plazo Fijo UVA|PRINCIPALES OPERACIONES PASIVAS EN D[OÓ]LARES/i,
  )
  return parsearFilasPlazoTnaTeaProvincia(bloque).filter(fila => fila.tna > 0.05)
}

/**
 * USD transferibles e intransferibles (personas).
 * @param {string} textoPdf
 */
export function parsearProvinciaPlazoFijoTradicionalDolares(textoPdf) {
  const bloque = bloqueEntre(
    textoPdf,
    /PRINCIPALES OPERACIONES PASIVAS EN D[OÓ]LARES ESTADOUNIDENSES/i,
    /Plazo Fijo Digital|Productos sujetos|TNAV:|Última actualizaci[oó]n/i,
  )
  const filas = parsearFilasPlazoTnaTeaProvincia(bloque).filter(
    fila => fila.tna > 0 && fila.tna <= 0.1,
  )

  // Para /usd/plazos-fijos: columnas 30/60/90/180/365 con día representativo.
  /** @type {Map<number, (typeof filas)[0]>} */
  const porColumna = new Map()
  for (const fila of filas) {
    let clave = null
    if (fila.plazoMinDias === 30) clave = 30
    else if (fila.plazoMinDias === 60) clave = 60
    else if (fila.plazoMinDias === 90) clave = 90
    else if (fila.plazoMinDias === 180) clave = 180
    else if (fila.plazoMinDias >= 360) clave = 365
    if (clave == null || porColumna.has(clave)) continue
    porColumna.set(clave, {
      ...fila,
      plazoMinDias: clave,
      plazoMaxDias: clave,
    })
  }

  return [...porColumna.values()].sort((a, b) => a.plazoMinDias - b.plazoMinDias)
}

/**
 * @param {string} textoPdf
 */
export function parsearProvinciaUvaPrecancelable(textoPdf) {
  const bloque = bloqueEntre(
    textoPdf,
    /Plazo Fijo UVA Cancelaci[oó]n Anticipada/i,
    /PRINCIPALES OPERACIONES PASIVAS EN D[OÓ]LARES|Productos sujetos/i,
  )

  const tramoMatch = bloque.match(
    /de\s+(\d+)\s+a\s+m[aá]s\s+d[ií]as\s*([\d]+(?:[.,]\d+)?)\s*%\s*([\d]+(?:[.,]\d+)?)\s*%/i,
  )
  const precancelMatch = bloque.match(
    /A partir de los\s+(\d+)\s+d[ií]as[^\d]*([\d]+(?:[.,]\d+)?)\s*%\s*([\d]+(?:[.,]\d+)?)\s*%/i,
  )

  const plazoMinDias = tramoMatch
    ? Number.parseInt(tramoMatch[1], 10)
    : 90
  const tna = tramoMatch ? parsearPorcentaje(tramoMatch[2]) : null
  const tea = tramoMatch ? parsearPorcentaje(tramoMatch[3]) : null
  const plazoPrecancelacionDias = precancelMatch
    ? Number.parseInt(precancelMatch[1], 10)
    : 30
  const tnaPrecancelacion = precancelMatch
    ? parsearPorcentaje(precancelMatch[2])
    : null
  const teaPrecancelacion = precancelMatch
    ? parsearPorcentaje(precancelMatch[3])
    : null

  if (tna == null) return null

  return {
    plazoMinDias,
    plazoMaxDias: null,
    plazoPrecancelacionDias,
    tna,
    tea,
    tnaPrecancelacion,
    teaPrecancelacion,
  }
}

/**
 * @param {string} textoPdf
 * @param {string} [pdfUrl]
 */
export function parsearProvinciaPlazoFijoPdf(textoPdf, pdfUrl) {
  const digital = parsearProvinciaPlazoFijoDigitalPesos(textoPdf)
  if (!digital.length) return null

  const tasas = digital.map(fila => ({
    montoMinimo: null,
    montoMaximo: null,
    plazoMinDias: fila.plazoMinDias,
    plazoMaxDias: fila.plazoMaxDias,
    tna: fila.tna,
    etiqueta: 'BIP / TAS',
  }))

  const tna30 =
    tasas.find(tramo => tramo.plazoMinDias === 30)?.tna ?? null
  const uva = parsearProvinciaUvaPrecancelable(textoPdf)
  const enlacePdf = pdfUrl || URL_BANCO_PROVINCIA_PLAZO_FIJO_PDF_FALLBACK

  return {
    tasas,
    tna30,
    uvaPrecancelable: uva,
    condiciones:
      'Plazo Fijo Digital BIP / TAS — Persona Humana. Tarifario oficial Banco Provincia (Tasas vigentes). Orientativo; consultar vigencia al operar.',
    condicionesCorto: 'BIP / TAS',
    enlace: URL_BANCO_PROVINCIA_INVERTI,
    pdf: enlacePdf,
  }
}

/**
 * @param {string} textoPdf
 * @param {string} [pdfUrl]
 */
export function mapearProvinciaPlazoFijoUsd(textoPdf, pdfUrl) {
  const tramos = parsearProvinciaPlazoFijoTradicionalDolares(textoPdf)
  if (!tramos.length) return null

  const tasas = tramos.map(fila => ({
    montoMinimo: null,
    montoMaximo: null,
    plazoMinDias: fila.plazoMinDias,
    plazoMaxDias: fila.plazoMaxDias,
    tna: fila.tna,
    tea: fila.tea,
    etiqueta: 'Personas',
  }))
  const tna30 = tasas.find(tramo => tramo.plazoMinDias === 30)?.tna ?? null
  const tea30 = tasas.find(tramo => tramo.plazoMinDias === 30)?.tea ?? null
  const enlacePdf = pdfUrl || URL_BANCO_PROVINCIA_PLAZO_FIJO_PDF_FALLBACK

  return {
    entidad: 'BANCO DE LA PROVINCIA DE BUENOS AIRES',
    nombreComercial: 'Banco Provincia',
    logo: LOGO_BANCO_PROVINCIA,
    moneda: 'USD',
    canal: 'Personas',
    enlace: enlacePdf,
    condiciones:
      'Plazo fijo tradicional en dólares — transferibles e intransferibles. Tarifario oficial Banco Provincia. Orientativo; consultar vigencia al operar.',
    condicionesCorto: 'Personas',
    tna: tna30,
    tea: tea30,
    tasas,
  }
}

/**
 * @param {NonNullable<ReturnType<typeof parsearProvinciaUvaPrecancelable>>} uva
 * @param {string} [pdfUrl]
 */
export function mapearProvinciaUvaPrecancelable(uva, pdfUrl) {
  if (!uva) return []

  const enlace = pdfUrl || URL_BANCO_PROVINCIA_PLAZO_FIJO_PDF_FALLBACK

  return [
    {
      id: 'banco-provincia',
      entidad: 'Banco de la Provincia de Buenos Aires',
      logo: LOGO_BANCO_PROVINCIA,
      enlace,
      canal: 'Home Banking BIP / Presencial',
      moneda: 'ARS',
      plazoMinDias: uva.plazoMinDias,
      plazoMaxDias: uva.plazoMaxDias,
      plazoPrecancelacionDias: uva.plazoPrecancelacionDias,
      avisoPrecancelacionDias: null,
      montoMinimo: null,
      montoMaximo: null,
      modalidad: null,
      tna: uva.tna,
      tea: uva.tea,
      tnaPrecancelacion: uva.tnaPrecancelacion,
      teaPrecancelacion: uva.teaPrecancelacion,
    },
  ]
}

/**
 * @param {Array<object>} items
 * @param {{ tasas: Array<object>, tna30?: number|null, condiciones?: string, condicionesCorto?: string, enlace?: string }|null} detalle
 */
export function enriquecerPlazoFijoConBancoProvincia(items, detalle) {
  if (!detalle?.tasas?.length) return items

  return items.map(item => {
    const entidad = item.entidad?.toUpperCase() ?? ''
    if (
      !entidad.includes('PROVINCIA DE BUENOS AIRES') &&
      !entidad.includes('BANCO PROVINCIA')
    ) {
      return item
    }

    return {
      ...item,
      tasas: detalle.tasas,
      condiciones: detalle.condiciones ?? item.condiciones,
      condicionesCorto: detalle.condicionesCorto ?? item.condicionesCorto,
      enlace: detalle.enlace ?? item.enlace,
      ...(detalle.tna30 != null
        ? { tnaClientes: detalle.tna30, tnaNoClientes: detalle.tna30 }
        : {}),
    }
  })
}

async function resolverPdfUrl() {
  try {
    const respuesta = await axios.get(URL_BANCO_PROVINCIA_INVERTI_CMS, {
      timeout: 20000,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; ArgentinaDatos/1.0; +https://argentinadatos.com)',
        Accept: 'application/json,text/plain,*/*',
      },
      responseType: 'text',
      transformResponse: [data => data],
    })
    const url = resolverUrlPdfProvinciaPlazoFijo(String(respuesta.data ?? ''))
    return url || URL_BANCO_PROVINCIA_PLAZO_FIJO_PDF_FALLBACK
  } catch {
    return URL_BANCO_PROVINCIA_PLAZO_FIJO_PDF_FALLBACK
  }
}

async function descargarYParsearPdf() {
  const pdfUrl = await resolverPdfUrl()
  const respuesta = await axios.get(pdfUrl, {
    responseType: 'arraybuffer',
    timeout: 30000,
    headers: {
      'User-Agent':
        'Mozilla/5.0 (compatible; ArgentinaDatos/1.0; +https://argentinadatos.com)',
      Accept: 'application/pdf,*/*',
    },
  })
  const parsed = await pdf(Buffer.from(respuesta.data))
  return { texto: parsed.text || '', pdfUrl }
}

export async function extraerBancoProvinciaPlazoFijo() {
  try {
    const { texto, pdfUrl } = await descargarYParsearPdf()
    const detalle = parsearProvinciaPlazoFijoPdf(texto, pdfUrl)
    if (!detalle) {
      logMensaje(log, 'No se parsearon tasas ARS de Banco Provincia')
      return null
    }

    logMensaje(log, 'Tasas Banco Provincia ARS extraídas', {
      tramos: detalle.tasas.length,
      tna30: detalle.tna30,
      pdfUrl,
    })
    return detalle
  } catch (error) {
    logError(log, error)
    return null
  }
}

export async function extraerBancoProvinciaUvaPrecancelable() {
  try {
    const { texto, pdfUrl } = await descargarYParsearPdf()
    const uva = parsearProvinciaUvaPrecancelable(texto)
    return mapearProvinciaUvaPrecancelable(uva, pdfUrl)
  } catch (error) {
    logError(log, error)
    return []
  }
}

export async function extraerBancoProvinciaPlazoFijoUsd() {
  try {
    const { texto, pdfUrl } = await descargarYParsearPdf()
    const item = mapearProvinciaPlazoFijoUsd(texto, pdfUrl)
    if (!item) {
      logMensaje(log, 'No se parsearon tasas USD de Banco Provincia')
      return null
    }

    logMensaje(log, 'Tasas Banco Provincia USD extraídas', {
      tramos: item.tasas.length,
      tna30: item.tna,
      pdfUrl,
    })
    return item
  } catch (error) {
    logError(log, error)
    return null
  }
}
