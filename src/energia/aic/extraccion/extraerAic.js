import {
  CONCURRENCIA,
  INTENTOS,
  SITIO_BASE,
  TIMEOUT_MS,
  URL_CAUDALES,
  URL_EMBALSES,
  USER_AGENT,
} from '@/energia/aic/catalogo.js'
import {
  parsearCaudalesProgramados,
  parsearDetalleEmbalse,
  parsearListaEmbalses,
} from '@/energia/aic/normalizacion/parsearAic.js'

/**
 * @param {unknown[]} items
 * @param {number} concurrencia
 * @param {(item: unknown, indice: number) => Promise<unknown>} fn
 */
export async function mapPool(items, concurrencia, fn) {
  const salida = new Array(items.length)
  let siguiente = 0

  async function worker() {
    while (siguiente < items.length) {
      const indice = siguiente
      siguiente += 1
      salida[indice] = await fn(items[indice], indice)
    }
  }

  const n = Math.max(1, Math.min(concurrencia, items.length || 1))
  if (!items.length) return salida
  await Promise.all(Array.from({ length: n }, () => worker()))
  return salida
}

/**
 * @param {number} intento 0-based
 */
function esperaBackoff(intento) {
  return 500 * 2 ** intento
}

/**
 * @param {string} url
 * @param {{ fetchImpl?: typeof fetch, intentos?: number, timeoutMs?: number, recurso: string }} opciones
 */
export async function fetchHtmlAic(
  url,
  { fetchImpl = fetch, intentos = INTENTOS, timeoutMs = TIMEOUT_MS, recurso },
) {
  let ultimoError = null

  for (let intento = 0; intento < intentos; intento++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)

    try {
      const respuesta = await fetchImpl(url, {
        method: 'GET',
        headers: {
          Accept: 'text/html,application/xhtml+xml',
          'User-Agent': USER_AGENT,
        },
        signal: controller.signal,
        redirect: 'follow',
      })

      if (respuesta.status === 429 || respuesta.status >= 500) {
        ultimoError = new Error(`AIC ${recurso}: HTTP ${respuesta.status}`)
        await new Promise(r => setTimeout(r, esperaBackoff(intento)))
        continue
      }

      if (!respuesta.ok) {
        throw new Error(`AIC ${recurso}: HTTP ${respuesta.status}`)
      }

      return await respuesta.text()
    } catch (error) {
      const abortado =
        error?.name === 'AbortError' ||
        /aborted|timeout|ETIMEDOUT|ECONNRESET|ENOTFOUND|fetch failed/i.test(
          String(error?.message || error),
        )
      const reintentable =
        abortado || /HTTP (429|5\d\d)/.test(String(error?.message))

      ultimoError = error instanceof Error ? error : new Error(String(error))

      if (!reintentable || intento === intentos - 1) {
        throw ultimoError
      }

      await new Promise(r => setTimeout(r, esperaBackoff(intento)))
    } finally {
      clearTimeout(timer)
    }
  }

  throw ultimoError || new Error(`AIC ${recurso}: fallo desconocido`)
}

/**
 * @param {{ fetchImpl?: typeof fetch }} [opciones]
 */
export async function extraerListaEmbalses({ fetchImpl = fetch } = {}) {
  const html = await fetchHtmlAic(URL_EMBALSES, {
    fetchImpl,
    recurso: 'lista de embalses',
  })
  const filas = parsearListaEmbalses(html)
  if (!filas.length) {
    throw new Error('AIC: la lista de embalses no trajo enlaces de detalle')
  }
  return filas
}

/**
 * @param {{ url: string, aicId: number, nombre?: string }} embalse
 * @param {{ fetchImpl?: typeof fetch }} [opciones]
 */
export async function extraerDetalleEmbalse(
  embalse,
  { fetchImpl = fetch } = {},
) {
  const url = embalse.url.startsWith('http')
    ? embalse.url
    : new URL(embalse.url, `${SITIO_BASE}/`).toString()
  const html = await fetchHtmlAic(url, {
    fetchImpl,
    recurso: `detalle ${embalse.nombre || embalse.aicId}`,
  })
  return parsearDetalleEmbalse(html)
}

/**
 * @param {Array<object>} lista
 * @param {{ fetchImpl?: typeof fetch, concurrencia?: number }} [opciones]
 */
export async function extraerDetallesEmbalses(
  lista,
  { fetchImpl = fetch, concurrencia = CONCURRENCIA } = {},
) {
  return mapPool(lista, concurrencia, async embalse => {
    const detalle = await extraerDetalleEmbalse(embalse, { fetchImpl })
    return { lista: embalse, detalle }
  })
}

/**
 * @param {{ fetchImpl?: typeof fetch }} [opciones]
 */
export async function extraerCaudalesProgramados({ fetchImpl = fetch } = {}) {
  const html = await fetchHtmlAic(URL_CAUDALES, {
    fetchImpl,
    recurso: 'caudales programados',
  })
  return parsearCaudalesProgramados(html)
}
