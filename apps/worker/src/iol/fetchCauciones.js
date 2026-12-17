import axios from 'axios'
import { cleanIolError } from './auth.js'
import { mapCaucionesPayload } from './mapCaucionBook.js'

const API_URL = 'https://api.iolinversiones.com'
const CURRENCIES = ['ARS', 'USD']
const QUOTE_CONCURRENCY = 8

/**
 * Curva de cauciones por moneda desde el book de IOL Inversiones.
 * @param {string} accessToken
 * @returns {Promise<{ titulos: Array<{ plazo: number, montoContado: number, tasaPromedio: number, fechaVencimiento: string, moneda: 'ars' | 'usd' }> }>}
 */
export async function fetchCauciones(accessToken) {
  /** @type {Record<string, Array<object>>} */
  const termsByCurrency = {}
  /** @type {Array<{ currency: string, term: object }>} */
  const jobs = []

  for (const currency of CURRENCIES) {
    const terms = await getData(
      `/broker/market-data/repos/terms?currency=${currency}`,
      accessToken,
      `terms ${currency}`,
    )
    if (!Array.isArray(terms)) {
      throw new Error(`IOL terms ${currency}: respuesta inválida`)
    }
    termsByCurrency[currency] = terms
    for (const term of terms) jobs.push({ currency, term })
  }

  /** @type {Map<number, Array<object>>} */
  const quotesByTermId = new Map()
  await mapPool(jobs, QUOTE_CONCURRENCY, async ({ currency, term }) => {
    const termId = term?.term_id
    const levels = await getData(
      `/broker/market-data/repos/quotes?term_id=${encodeURIComponent(termId)}&currency=${currency}`,
      accessToken,
      `quotes ${currency} ${termId}`,
    )
    if (!Array.isArray(levels)) {
      throw new Error(`IOL quotes ${currency} ${termId}: respuesta inválida`)
    }
    quotesByTermId.set(termId, levels)
  })

  return mapCaucionesPayload(termsByCurrency, quotesByTermId)
}

async function getData(path, accessToken, label) {
  try {
    const { data: body } = await axios.get(`${API_URL}${path}`, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      timeout: 30_000,
    })
    if (body?.error) {
      const detail =
        typeof body.error === 'string'
          ? body.error
          : body.error.message || body.error.code || 'error'
      throw new Error(`IOL ${label}: ${detail}`)
    }
    return body?.data
  } catch (err) {
    if (err instanceof Error && err.config == null && err.response == null) {
      throw err
    }
    throw cleanIolError(err, label)
  }
}

async function mapPool(items, limit, fn) {
  if (items.length === 0) return
  const queue = items.slice()
  const workers = Array.from(
    { length: Math.min(limit, queue.length) },
    async () => {
      while (queue.length > 0) {
        const item = queue.shift()
        await fn(item)
      }
    },
  )
  await Promise.all(workers)
}
