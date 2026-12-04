import axios from 'axios'
import { load } from 'cheerio'
import { porcentajeADecimal } from '@/finanzas/compartido/utils/tasas.js'
import { logGrupo, logError, logMensaje } from '@/log.js'

export const URL_MASVENTAS_PLAZO_FIJO_WEB =
  'https://www.bancomasventas.com.ar/personas/inversiones/plazo-fijo-web'

export const URL_MASVENTAS_PLAZO_FIJO_ELECTRONICO =
  'https://www.bancomasventas.com.ar/personas/inversiones/plazo-fijo-electronico'

export const URL_MASVENTAS_PLAZO_FIJO_UVA =
  'https://www.bancomasventas.com.ar/personas/inversiones/plazo-fijo-uva'

const MONTO_MAX_ELECTRONICO = 10_000_000
const HEADERS_HTML = {
  'User-Agent':
    'Mozilla/5.0 (compatible; ArgentinaDatos/1.0; +https://argentinadatos.com)',
  Accept: 'text/html,*/*',
}

const log = logGrupo({
  fuente: 'extraerMasventasPlazoFijo',
  tipo: 'plazoFijo',
})

/**
 * @param {string} texto
 * @returns {number|null}
 */
function parsearDias(texto) {
  const match = String(texto).match(/(\d+)\s*d[ií]as?/i)
  if (!match) return null
  const dias = Number.parseInt(match[1], 10)
  return Number.isNaN(dias) ? null : dias
}

/**
 * @param {string} texto
 * @returns {number|null}
 */
function parsearPorcentajeCelda(texto) {
  const match = String(texto).match(/([\d]+(?:[.,]\d+)?)\s*%/)
  if (!match) return null
  return porcentajeADecimal(match[1].replace(',', '.'))
}

/**
 * @param {string} texto
 * @returns {number|null}
 */
function parsearMontoPesos(texto) {
  const match = String(texto).match(
    /\$?\s*([\d]{1,3}(?:\.\d{3})+|\d+)\s*(?:mil)?/i,
  )
  if (!match) return null
  const bruto = match[1].replace(/\./g, '')
  const numero = Number.parseInt(bruto, 10)
  return Number.isNaN(numero) ? null : numero
}

/**
 * @param {import('cheerio').CheerioAPI} $
 * @param {import('cheerio').Element} table
 */
function filasTabla($, table) {
  /** @type {string[][]} */
  const filas = []
  $(table)
    .find('tbody tr')
    .each((_, tr) => {
      const celdas = $(tr)
        .find('td')
        .map((__, td) => $(td).text().replace(/\s+/g, ' ').trim())
        .get()
      if (celdas.length) filas.push(celdas)
    })
  return filas
}

/**
 * Parsea la tabla de plazos tradicionales del Plazo Fijo Web.
 * @param {string} html
 * @returns {Array<{ montoMinimo: null, montoMaximo: null, plazoMinDias: number, plazoMaxDias: number, tna: number, etiqueta: string }>}
 */
export function parsearMasventasPlazoFijoWebTasas(html) {
  if (!html || typeof html !== 'string') return []

  const $ = load(html)
  /** @type {Array<{ montoMinimo: null, montoMaximo: null, plazoMinDias: number, plazoMaxDias: number, tna: number, etiqueta: string }>} */
  const tasas = []

  $('table.table-striped').each((_, table) => {
    const encabezado = $(table).find('thead').text().toLowerCase()
    if (!encabezado.includes('plazo') || !encabezado.includes('tna')) return

    for (const celdas of filasTabla($, table)) {
      if (celdas.length < 2) continue
      // Segunda tabla: UVA PRECANCELABLE — no entra en tasas tradicionales.
      if (/uva|precancelable/i.test(celdas[0])) continue

      const plazo = parsearDias(celdas[0])
      const tna = parsearPorcentajeCelda(celdas[1])
      if (plazo == null || tna == null) continue

      tasas.push({
        montoMinimo: null,
        montoMaximo: null,
        plazoMinDias: plazo,
        plazoMaxDias: plazo,
        tna,
        etiqueta: 'Web',
      })
    }
  })

  return tasas.sort((a, b) => a.plazoMinDias - b.plazoMinDias)
}

/**
 * Parsea tasas tradicionales del Plazo Fijo Electrónico (HB), sin precancelable.
 * @param {string} html
 * @returns {Array<{ montoMinimo: null, montoMaximo: number, plazoMinDias: number, plazoMaxDias: number, tna: number, etiqueta: string }>}
 */
export function parsearMasventasPlazoFijoElectronicoTasas(html) {
  if (!html || typeof html !== 'string') return []

  const $ = load(html)
  /** @type {Array<{ montoMinimo: null, montoMaximo: number, plazoMinDias: number, plazoMaxDias: number, tna: number, etiqueta: string }>} */
  const tasas = []

  $('table.table-striped').each((_, table) => {
    const bloque = `${$(table).prevAll('h1,h2,h3,h4,p,div').first().text()} ${$(table).find('thead').text()}`.toLowerCase()
    if (!bloque.includes('electrónico') && !bloque.includes('electronico')) {
      return
    }
    if (bloque.includes('precancelable')) return

    const montoMaximo =
      parsearMontoPesos(bloque.match(/hasta\s*\$?\s*([\d.\s]+)/i)?.[0] ?? '') ??
      MONTO_MAX_ELECTRONICO

    for (const celdas of filasTabla($, table)) {
      if (celdas.length < 2) continue
      if (/uva|precancelable/i.test(celdas[0])) continue

      const plazo = parsearDias(celdas[0])
      const tna = parsearPorcentajeCelda(celdas[1])
      if (plazo == null || tna == null) continue

      tasas.push({
        montoMinimo: null,
        montoMaximo,
        plazoMinDias: plazo,
        plazoMaxDias: plazo,
        tna,
        etiqueta: 'Electrónico',
      })
    }
  })

  return tasas.sort((a, b) => a.plazoMinDias - b.plazoMinDias)
}

/**
 * Parsea el UVA precancelable publicado en la página Plazo Fijo Web.
 * @param {string} html
 * @returns {{ plazoMinDias: number, tna: number, tea: number|null }|null}
 */
export function parsearMasventasUvaPrecancelable(html) {
  if (!html || typeof html !== 'string') return null

  const $ = load(html)
  let encontrado = null

  $('table.table-striped tbody tr').each((_, tr) => {
    if (encontrado) return
    const celdas = $(tr)
      .find('td')
      .map((__, td) => $(td).text().replace(/\s+/g, ' ').trim())
      .get()
    if (celdas.length < 2) return
    if (!/uva\s+precancelable/i.test(celdas[0])) return

    const plazo = parsearDias(celdas[0])
    const tna = parsearPorcentajeCelda(celdas[1])
    const tea =
      celdas.length >= 3 ? parsearPorcentajeCelda(celdas[2]) : null
    if (plazo == null || tna == null) return

    encontrado = { plazoMinDias: plazo, tna, tea }
  })

  return encontrado
}

/**
 * Condiciones del UVA precancelable desde la página dedicada.
 * @param {string} html
 */
export function parsearMasventasUvaCondiciones(html) {
  if (!html || typeof html !== 'string') return null

  const texto = load(html)('body')
    .text()
    .replace(/\s+/g, ' ')
    .trim()
  if (!/uva/i.test(texto)) return null

  const plazoMinDias =
    Number.parseInt(
      texto.match(/Plazo\s+M[ií]nimo:\s*(\d+)\s*d[ií]as/i)?.[1] ?? '',
      10,
    ) ||
    Number.parseInt(
      texto.match(/plazos?\s+de\s+(\d+)\s*d[ií]as/i)?.[1] ?? '',
      10,
    ) ||
    null

  const plazoPrecancelacionDias =
    Number.parseInt(
      texto.match(
        /precancelaci[oó]n\s+a\s+partir\s+de\s+los\s+(\d+)\s*d[ií]as/i,
      )?.[1] ?? '',
      10,
    ) || null

  const avisoPrecancelacionDias =
    Number.parseInt(
      texto.match(
        /antelaci[oó]n\s+de\s+(\d+)\s*d[ií]as\s+h[aá]biles/i,
      )?.[1] ?? '',
      10,
    ) || null

  const montoMinimo =
    parsearMontoPesos(
      texto.match(/Monto\s+m[ií]nimo[^$]*\$?\s*([\d.\s]+)/i)?.[0] ?? '',
    ) ?? null

  const montoMaximo =
    parsearMontoPesos(
      texto.match(/Monto\s+[Mm][aá]ximo[^$0-9]*\$?\s*([\d.\s]+)/i)?.[0] ??
        texto.match(/Monto\s+m[aá]ximo:\s*\$?\s*([\d.\s]+)/i)?.[0] ??
        '',
    ) ?? null

  const tna =
    parsearPorcentajeCelda(
      texto.match(/TASA:\s*([\d.,]+)\s*%?\s*TNA/i)?.[0] ??
        texto.match(/(\d+[.,]\d+|\d+)\s*%\s*TNA/i)?.[0] ??
        '',
    ) ?? null

  if (
    plazoMinDias == null &&
    plazoPrecancelacionDias == null &&
    tna == null
  ) {
    return null
  }

  return {
    plazoMinDias,
    plazoMaxDias: plazoMinDias,
    plazoPrecancelacionDias,
    avisoPrecancelacionDias,
    montoMinimo,
    montoMaximo,
    tna,
    tea: tna,
  }
}

/**
 * Une tasas Web + Electrónico (Electrónico primero para matching por monto).
 * @param {Array<object>} tasasWeb
 * @param {Array<object>} tasasElectronico
 */
export function combinarTasasMasventas(tasasWeb, tasasElectronico) {
  return [...(tasasElectronico ?? []), ...(tasasWeb ?? [])]
}

/**
 * @param {string} htmlWeb
 * @param {string} [htmlElectronico]
 */
export function parsearMasventasPlazoFijoWeb(htmlWeb, htmlElectronico = '') {
  const tasasWeb = parsearMasventasPlazoFijoWebTasas(htmlWeb)
  const tasasElectronico = htmlElectronico
    ? parsearMasventasPlazoFijoElectronicoTasas(htmlElectronico)
    : []
  const tasas = combinarTasasMasventas(tasasWeb, tasasElectronico)
  if (!tasas.length) return null

  const tnaWeb30 =
    tasasWeb.find(tramo => tramo.plazoMinDias === 30)?.tna ?? null
  const tnaElectronico30 =
    tasasElectronico.find(tramo => tramo.plazoMinDias === 30)?.tna ?? null

  return {
    tasas,
    tnaWeb30,
    tnaElectronico30,
    tna30: tnaWeb30,
    uvaPrecancelable: parsearMasventasUvaPrecancelable(htmlWeb),
    condiciones:
      'Tasas Plazo Fijo Web y Electrónico (HB) en pesos publicadas en bancomasventas.com.ar. Orientativas; consultar vigencia al operar.',
    condicionesCorto: tasasElectronico.length
      ? 'Web / Electrónico'
      : 'Plazo Fijo Web',
    enlace: URL_MASVENTAS_PLAZO_FIJO_WEB,
  }
}

/**
 * Combina tasa de la tabla Web con condiciones de la página UVA.
 * @param {{ plazoMinDias: number, tna: number, tea: number|null }|null} desdeWeb
 * @param {ReturnType<typeof parsearMasventasUvaCondiciones>} desdeUva
 */
export function fusionarMasventasUvaPrecancelable(desdeWeb, desdeUva) {
  if (!desdeWeb && !desdeUva) return null

  const tna = desdeUva?.tna ?? desdeWeb?.tna ?? null
  const tea = desdeWeb?.tea ?? desdeUva?.tea ?? tna
  // Página dedicada (180d) manda sobre la fila resumida de la Web (90d).
  const plazoMinDias =
    desdeUva?.plazoMinDias ?? desdeWeb?.plazoMinDias ?? null
  if (tna == null || plazoMinDias == null) return null

  return {
    plazoMinDias,
    plazoMaxDias: desdeUva?.plazoMaxDias ?? plazoMinDias,
    plazoPrecancelacionDias: desdeUva?.plazoPrecancelacionDias ?? null,
    avisoPrecancelacionDias: desdeUva?.avisoPrecancelacionDias ?? null,
    montoMinimo: desdeUva?.montoMinimo ?? null,
    montoMaximo: desdeUva?.montoMaximo ?? null,
    tna,
    tea,
  }
}

/**
 * @param {Array<object>} items
 * @param {{ tasas: Array<object>, tnaWeb30?: number|null, tnaElectronico30?: number|null, tna30?: number|null, condiciones?: string, condicionesCorto?: string, enlace?: string }|null} detalle
 */
export function enriquecerPlazoFijoConMasventas(items, detalle) {
  if (!detalle?.tasas?.length) {
    return items
  }

  return items.map(item => {
    if (!item.entidad?.toUpperCase().includes('MASVENTAS')) {
      return item
    }

    return {
      ...item,
      tasas: detalle.tasas,
      condiciones: detalle.condiciones ?? item.condiciones,
      condicionesCorto: detalle.condicionesCorto ?? item.condicionesCorto,
      enlace: detalle.enlace ?? item.enlace,
      ...(detalle.tnaElectronico30 != null
        ? { tnaClientes: detalle.tnaElectronico30 }
        : {}),
      ...(detalle.tnaWeb30 != null
        ? { tnaNoClientes: detalle.tnaWeb30 }
        : detalle.tna30 != null
          ? { tnaNoClientes: detalle.tna30 }
          : {}),
    }
  })
}

async function getHtml(url) {
  const respuesta = await axios.get(url, {
    timeout: 30000,
    headers: HEADERS_HTML,
  })
  return String(respuesta.data ?? '')
}

export async function extraerMasventasPlazoFijo() {
  try {
    const [htmlWeb, htmlElectronico] = await Promise.all([
      getHtml(URL_MASVENTAS_PLAZO_FIJO_WEB),
      getHtml(URL_MASVENTAS_PLAZO_FIJO_ELECTRONICO),
    ])

    const detalle = parsearMasventasPlazoFijoWeb(htmlWeb, htmlElectronico)
    if (!detalle) {
      logMensaje(log, 'No se parsearon tasas de Banco Masventas Plazo Fijo')
      return null
    }

    logMensaje(log, 'Tasas Masventas Plazo Fijo extraídas', {
      tramos: detalle.tasas.length,
      tnaWeb30: detalle.tnaWeb30,
      tnaElectronico30: detalle.tnaElectronico30,
      uvaPrecancelable: Boolean(detalle.uvaPrecancelable),
    })

    return detalle
  } catch (error) {
    logError(log, error)
    return null
  }
}

/**
 * Extrae UVA precancelable (tabla Web + condiciones página UVA).
 */
export async function extraerMasventasUvaPrecancelableDetalle() {
  try {
    const [htmlWeb, htmlUva] = await Promise.all([
      getHtml(URL_MASVENTAS_PLAZO_FIJO_WEB),
      getHtml(URL_MASVENTAS_PLAZO_FIJO_UVA),
    ])

    return fusionarMasventasUvaPrecancelable(
      parsearMasventasUvaPrecancelable(htmlWeb),
      parsearMasventasUvaCondiciones(htmlUva),
    )
  } catch (error) {
    logError(log, error)
    return null
  }
}
