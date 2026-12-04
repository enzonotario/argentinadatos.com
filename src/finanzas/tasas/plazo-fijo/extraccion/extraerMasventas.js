import axios from 'axios'
import { load } from 'cheerio'
import { porcentajeADecimal } from '@/finanzas/compartido/utils/tasas.js'
import { logGrupo, logError, logMensaje } from '@/log.js'

export const URL_MASVENTAS_PLAZO_FIJO_WEB =
  'https://www.bancomasventas.com.ar/personas/inversiones/plazo-fijo-web'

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
 * Parsea la tabla de plazos tradicionales del Plazo Fijo Web.
 * @param {string} html
 * @returns {Array<{ montoMinimo: null, montoMaximo: null, plazoMinDias: number, plazoMaxDias: number, tna: number }>}
 */
export function parsearMasventasPlazoFijoWebTasas(html) {
  if (!html || typeof html !== 'string') return []

  const $ = load(html)
  /** @type {Array<{ montoMinimo: null, montoMaximo: null, plazoMinDias: number, plazoMaxDias: number, tna: number }>} */
  const tasas = []

  $('table.table-striped').each((_, table) => {
    const encabezado = $(table).find('thead').text().toLowerCase()
    if (!encabezado.includes('plazo') || !encabezado.includes('tna')) return

    $(table)
      .find('tbody tr')
      .each((__, tr) => {
        const celdas = $(tr)
          .find('td')
          .map((___, td) => $(td).text().replace(/\s+/g, ' ').trim())
          .get()
        if (celdas.length < 2) return

        // Segunda tabla: UVA PRECANCELABLE — no entra en tasas tradicionales.
        if (/uva|precancelable/i.test(celdas[0])) return

        const plazo = parsearDias(celdas[0])
        const tna = parsearPorcentajeCelda(celdas[1])
        if (plazo == null || tna == null) return

        tasas.push({
          montoMinimo: null,
          montoMaximo: null,
          plazoMinDias: plazo,
          plazoMaxDias: plazo,
          tna,
        })
      })
  })

  return tasas.sort((a, b) => a.plazoMinDias - b.plazoMinDias)
}

/**
 * Parsea el UVA precancelable publicado en la misma página web.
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
 * @param {string} html
 */
export function parsearMasventasPlazoFijoWeb(html) {
  const tasas = parsearMasventasPlazoFijoWebTasas(html)
  if (!tasas.length) return null

  const tna30 = tasas.find(tramo => tramo.plazoMinDias === 30)?.tna ?? null

  return {
    tasas,
    tna30,
    uvaPrecancelable: parsearMasventasUvaPrecancelable(html),
    condiciones:
      'Tasas Plazo Fijo Web en pesos publicadas en bancomasventas.com.ar. Orientativas; consultar vigencia al operar.',
    condicionesCorto: 'Plazo Fijo Web',
    enlace: URL_MASVENTAS_PLAZO_FIJO_WEB,
  }
}

/**
 * @param {Array<object>} items
 * @param {{ tasas: Array<object>, tna30?: number|null, condiciones?: string, condicionesCorto?: string, enlace?: string }|null} detalle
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
      ...(detalle.tna30 != null ? { tnaNoClientes: detalle.tna30 } : {}),
    }
  })
}

export async function extraerMasventasPlazoFijo() {
  try {
    const respuesta = await axios.get(URL_MASVENTAS_PLAZO_FIJO_WEB, {
      timeout: 30000,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; ArgentinaDatos/1.0; +https://argentinadatos.com)',
        Accept: 'text/html,*/*',
      },
    })

    const detalle = parsearMasventasPlazoFijoWeb(String(respuesta.data ?? ''))
    if (!detalle) {
      logMensaje(log, 'No se parsearon tasas de Banco Masventas Plazo Fijo Web')
      return null
    }

    logMensaje(log, 'Tasas Masventas Plazo Fijo Web extraídas', {
      tramos: detalle.tasas.length,
      tna30: detalle.tna30,
      uvaPrecancelable: Boolean(detalle.uvaPrecancelable),
    })

    return detalle
  } catch (error) {
    logError(log, error)
    return null
  }
}
