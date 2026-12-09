import axios from 'axios'
import { load } from 'cheerio'
import { porcentajeADecimal } from '@/finanzas/compartido/utils/tasas.js'
import { logGrupo, logError, logMensaje } from '@/log.js'

export const URL_BRUBANK_TASAS_INTERES =
  'https://help.brubank.com/es/articles/13128565-cuales-son-las-tasas-de-interes'

export const LOGO_BRUBANK =
  'https://api.argentinadatos.com/static/logos/brubank.png'

const HEADERS_HTML = {
  'User-Agent':
    'Mozilla/5.0 (compatible; ArgentinaDatos/1.0; +https://argentinadatos.com)',
  Accept: 'text/html,*/*',
}

const log = logGrupo({
  fuente: 'extraerBrubankPlazoFijo',
  tipo: 'plazoFijo',
})

/**
 * @param {string} texto
 * @returns {number|null}
 */
function parsearPorcentaje(texto) {
  const match = String(texto).match(/([\d]+(?:[.,]\d+)?)\s*%/)
  if (!match) return null
  return porcentajeADecimal(match[1].replace(',', '.'))
}

/**
 * 360 del tarifario → 365 para columnas CT.
 * @param {number} dias
 */
function normalizarPlazo(dias) {
  return dias === 360 ? 365 : dias
}

/**
 * @param {import('cheerio').CheerioAPI} $
 * @param {import('cheerio').Element} table
 * @returns {{ plazos: number[], tnas: (number|null)[], teas: (number|null)[] }|null}
 */
function parsearTablaPlazoTnaTea($, table) {
  /** @type {number[]} */
  let plazos = []
  /** @type {(number|null)[]} */
  let tnas = []
  /** @type {(number|null)[]} */
  let teas = []

  $(table)
    .find('tr')
    .each((_, tr) => {
      const celdas = $(tr)
        .find('td')
        .map((__, td) => $(td).text().replace(/\s+/g, ' ').trim())
        .get()
      if (celdas.length < 2) return

      const etiqueta = celdas[0].toLowerCase()
      const valores = celdas.slice(1)

      if (/plazo/.test(etiqueta)) {
        plazos = valores
          .map(v => Number.parseInt(String(v).replace(/[^\d]/g, ''), 10))
          .filter(n => !Number.isNaN(n))
        return
      }

      if (etiqueta.startsWith('tna')) {
        tnas = valores.map(parsearPorcentaje)
        return
      }

      if (etiqueta.startsWith('tea')) {
        teas = valores.map(parsearPorcentaje)
      }
    })

  if (!plazos.length || !tnas.length) return null
  return { plazos, tnas, teas }
}

/**
 * @param {string} html
 * @returns {Array<{ titulo: string, plazos: number[], tnas: (number|null)[], teas: (number|null)[] }>}
 */
export function parsearSeccionesTasasBrubank(html) {
  if (!html || typeof html !== 'string') return []

  const $ = load(html)
  /** @type {Array<{ titulo: string, plazos: number[], tnas: (number|null)[], teas: (number|null)[] }>} */
  const secciones = []

  $('h4').each((_, h4) => {
    const titulo = $(h4).text().replace(/\s+/g, ' ').trim()
    if (!/plazo\s+fijo/i.test(titulo)) return

    const table = $(h4)
      .closest('div')
      .nextAll('div.intercom-interblocks-table')
      .first()
      .find('table')
      .first()

    if (!table.length) return
    const parsed = parsearTablaPlazoTnaTea($, table.get(0))
    if (!parsed) return

    secciones.push({ titulo, ...parsed })
  })

  return secciones
}

/**
 * @param {string} html
 */
export function parsearBrubankPlazoFijoPesosPorPlan(html) {
  /** @type {Array<{ montoMinimo: null, montoMaximo: null, plazoMinDias: number, plazoMaxDias: number, tna: number, etiqueta: string }>} */
  const tasas = []

  for (const seccion of parsearSeccionesTasasBrubank(html)) {
    const planMatch = seccion.titulo.match(/PLAN\s+(ONE|PLUS|ULTRA)/i)
    if (!planMatch || /d[oó]lares|uva/i.test(seccion.titulo)) continue

    const etiqueta = `Plan ${planMatch[1][0].toUpperCase()}${planMatch[1].slice(1).toLowerCase()}`

    for (let i = 0; i < seccion.plazos.length; i++) {
      const tna = seccion.tnas[i]
      if (tna == null) continue
      const plazo = normalizarPlazo(seccion.plazos[i])
      tasas.push({
        montoMinimo: null,
        montoMaximo: null,
        plazoMinDias: plazo,
        plazoMaxDias: plazo,
        tna,
        etiqueta,
      })
    }
  }

  return tasas
}

/**
 * @param {string} html
 */
export function parsearBrubankPlazoFijoDolares(html) {
  const seccion = parsearSeccionesTasasBrubank(html).find(s =>
    /d[oó]lares/i.test(s.titulo),
  )
  if (!seccion) return []

  /** @type {Array<{ montoMinimo: null, montoMaximo: null, plazoMinDias: number, plazoMaxDias: number, tna: number, tea: number|null, etiqueta: string }>} */
  const tasas = []
  for (let i = 0; i < seccion.plazos.length; i++) {
    const tna = seccion.tnas[i]
    if (tna == null) continue
    const plazo = normalizarPlazo(seccion.plazos[i])
    tasas.push({
      montoMinimo: null,
      montoMaximo: null,
      plazoMinDias: plazo,
      plazoMaxDias: plazo,
      tna,
      tea: seccion.teas[i] ?? null,
      etiqueta: 'App',
    })
  }
  return tasas
}

/**
 * @param {string} html
 */
export function parsearBrubankUvaPrecancelable(html) {
  if (!html || typeof html !== 'string') return null

  const $ = load(html)
  /** @type {Array<{ plazoMinDias: number, plazoMaxDias: number, tna: number, tea: number|null }>} */
  const tramos = []
  let tnaPrecancelacion = null
  let teaPrecancelacion = null
  let encontrada = false

  $('h4').each((_, h4) => {
    if (encontrada) return
    if (!/uva/i.test($(h4).text())) return
    encontrada = true

    const table = $(h4)
      .closest('div')
      .nextAll('div.intercom-interblocks-table')
      .first()
      .find('table')
      .first()

    /** @type {string[][]} */
    const filas = []
    table.find('tr').each((__, tr) => {
      filas.push(
        $(tr)
          .find('td')
          .map((___, td) => $(td).text().replace(/\s+/g, ' ').trim())
          .get(),
      )
    })
    if (filas.length < 2) return

    const headers = filas[0]
    const filaTna = filas.find(f => /^tna/i.test(f[0]))
    const filaTea = filas.find(f => /^tea/i.test(f[0]))
    if (!filaTna) return

    const idxPrecancel = headers.findIndex(h => /precancel/i.test(h))
    if (idxPrecancel >= 0) {
      tnaPrecancelacion = parsearPorcentaje(filaTna[idxPrecancel])
      teaPrecancelacion = filaTea
        ? parsearPorcentaje(filaTea[idxPrecancel])
        : null
    }

    for (let i = 1; i < headers.length; i++) {
      if (/precancel/i.test(headers[i])) continue
      const plazo = Number.parseInt(headers[i].replace(/[^\d]/g, ''), 10)
      if (Number.isNaN(plazo)) continue
      const tna = parsearPorcentaje(filaTna[i])
      if (tna == null) continue
      tramos.push({
        plazoMinDias: plazo,
        plazoMaxDias: plazo,
        tna,
        tea: filaTea ? parsearPorcentaje(filaTea[i]) : null,
      })
    }
  })

  if (!tramos.length) return null

  return {
    tramos,
    tnaPrecancelacion,
    teaPrecancelacion,
    plazoPrecancelacionDias: 30,
  }
}

/**
 * @param {string} html
 */
export function mapearBrubankPlazoFijo(html) {
  const tasas = parsearBrubankPlazoFijoPesosPorPlan(html)
  if (!tasas.length) return null

  const tnaUltra30 =
    tasas.find(
      t => t.etiqueta === 'Plan Ultra' && t.plazoMinDias === 30,
    )?.tna ?? null
  const tnaOne30 =
    tasas.find(t => t.etiqueta === 'Plan One' && t.plazoMinDias === 30)
      ?.tna ?? null

  return {
    entidad: 'Brubank',
    logo: LOGO_BRUBANK,
    tnaClientes: tnaUltra30 ?? tnaOne30,
    tnaNoClientes: tnaOne30 ?? tnaUltra30,
    enlace: URL_BRUBANK_TASAS_INTERES,
    condiciones:
      'Plazo fijo clásico en pesos por plan (One / Plus / Ultra), canales electrónicos. Tarifario oficial Brubank Help Center. Orientativo; consultar vigencia al operar.',
    condicionesCorto: 'Planes One / Plus / Ultra',
    tasas,
  }
}

/**
 * @param {string} html
 */
export function mapearBrubankPlazoFijoUsd(html) {
  const tasas = parsearBrubankPlazoFijoDolares(html)
  if (!tasas.length) return null

  const tna30 = tasas.find(t => t.plazoMinDias === 30)?.tna ?? null
  const tea30 = tasas.find(t => t.plazoMinDias === 30)?.tea ?? null

  return {
    entidad: 'BRUBANK S.A.U.',
    nombreComercial: 'Brubank',
    logo: LOGO_BRUBANK,
    moneda: 'USD',
    canal: 'App',
    enlace: URL_BRUBANK_TASAS_INTERES,
    condiciones:
      'Plazo fijo clásico en dólares — canales electrónicos. Tarifario oficial Brubank Help Center. Orientativo; consultar vigencia al operar.',
    condicionesCorto: 'App',
    tna: tna30,
    tea: tea30,
    tasas,
  }
}

/**
 * @param {NonNullable<ReturnType<typeof parsearBrubankUvaPrecancelable>>} uva
 */
export function mapearBrubankUvaPrecancelable(uva) {
  if (!uva?.tramos?.length) return []

  return uva.tramos.map(tramo => ({
    id: `brubank-${tramo.plazoMinDias}`,
    entidad: 'Brubank',
    logo: LOGO_BRUBANK,
    enlace: URL_BRUBANK_TASAS_INTERES,
    canal: 'App Brubank',
    moneda: 'ARS',
    plazoMinDias: tramo.plazoMinDias,
    plazoMaxDias: tramo.plazoMaxDias,
    plazoPrecancelacionDias: uva.plazoPrecancelacionDias,
    avisoPrecancelacionDias: null,
    montoMinimo: null,
    montoMaximo: null,
    modalidad: null,
    tna: tramo.tna,
    tea: tramo.tea,
    tnaPrecancelacion: uva.tnaPrecancelacion,
    teaPrecancelacion: uva.teaPrecancelacion,
  }))
}

async function descargarHtml() {
  const respuesta = await axios.get(URL_BRUBANK_TASAS_INTERES, {
    timeout: 30000,
    headers: HEADERS_HTML,
  })
  return String(respuesta.data ?? '')
}

export async function extraerBrubankPlazoFijo() {
  try {
    const html = await descargarHtml()
    const item = mapearBrubankPlazoFijo(html)
    if (!item) {
      logMensaje(log, 'No se parsearon tasas ARS de Brubank')
      return null
    }
    logMensaje(log, 'Tasas Brubank ARS extraídas', {
      tramos: item.tasas.length,
      tna30: item.tnaClientes,
    })
    return item
  } catch (error) {
    logError(log, error)
    return null
  }
}

export async function extraerBrubankPlazoFijoUsd() {
  try {
    const html = await descargarHtml()
    const item = mapearBrubankPlazoFijoUsd(html)
    if (!item) {
      logMensaje(log, 'No se parsearon tasas USD de Brubank')
      return null
    }
    logMensaje(log, 'Tasas Brubank USD extraídas', {
      tramos: item.tasas.length,
      tna30: item.tna,
    })
    return item
  } catch (error) {
    logError(log, error)
    return null
  }
}

export async function extraerBrubankUvaPrecancelable() {
  try {
    const html = await descargarHtml()
    const uva = parsearBrubankUvaPrecancelable(html)
    return mapearBrubankUvaPrecancelable(uva)
  } catch (error) {
    logError(log, error)
    return []
  }
}
