/** Tope holgado para descartar puntas placeholder (p. ej. USD al 100%). */
const MAX_TASA = { ars: 400, usd: 30 }

/**
 * La API de IOL Inversiones no trae la tasa operada ni el volumen.
 * Publicamos la mejor punta colocadora (bid) y, si no hay, la mejor
 * tomadora (ask) para no vaciar plazos que solo tienen tomadores.
 * `montoContado` es el monto disponible en esa punta.
 *
 * @param {Array<{ bid?: { rate?: number, amount?: number }, ask?: { rate?: number, amount?: number } }> | null | undefined} levels
 * @param {'ars' | 'usd'} [moneda]
 * @returns {{ tasa: number, monto: number, lado: 'bid' | 'ask' } | null}
 */
export function pickCaucionQuote(levels, moneda) {
  const rows = Array.isArray(levels) ? levels : []
  const bids = []
  const asks = []

  for (const row of rows) {
    const bid = positiveLevel(row?.bid, moneda)
    const ask = positiveLevel(row?.ask, moneda)
    if (bid) bids.push(bid)
    if (ask) asks.push(ask)
  }

  const bestBid = bestLevel(bids, 'desc')
  if (bestBid) return { tasa: bestBid.rate, monto: bestBid.amount, lado: 'bid' }

  const bestAsk = bestLevel(asks, 'asc')
  if (bestAsk) return { tasa: bestAsk.rate, monto: bestAsk.amount, lado: 'ask' }

  return null
}

/**
 * @param {{ term_days?: number, due_date?: string }} term
 * @param {Array<object> | null | undefined} levels
 * @param {'ars' | 'usd'} moneda
 */
export function mapTermToTitulo(term, levels, moneda) {
  if (moneda !== 'ars' && moneda !== 'usd') return null
  const plazo = Number(term?.term_days)
  const fechaVencimiento = term?.due_date
  if (!Number.isInteger(plazo) || plazo <= 0 || !fechaVencimiento) return null

  const quote = pickCaucionQuote(levels, moneda)
  if (!quote) return null

  return {
    plazo,
    montoContado: quote.monto,
    tasaPromedio: quote.tasa,
    fechaVencimiento,
    moneda,
  }
}

/**
 * @param {Record<string, Array<object>>} termsByCurrency
 * @param {Map<number | string, Array<object>>} quotesByTermId
 */
export function mapCaucionesPayload(termsByCurrency, quotesByTermId) {
  /** @type {Array<object>} */
  const titulos = []
  const seen = new Set()

  for (const currency of ['ARS', 'USD']) {
    const moneda = currency.toLowerCase()
    const terms = termsByCurrency?.[currency] ?? termsByCurrency?.[moneda] ?? []
    for (const term of terms) {
      const levels =
        quotesByTermId.get(term?.term_id) ??
        quotesByTermId.get(String(term?.term_id))
      const titulo = mapTermToTitulo(term, levels, moneda)
      if (!titulo) continue
      const key = `${titulo.moneda}:${titulo.plazo}`
      if (seen.has(key)) continue
      seen.add(key)
      titulos.push(titulo)
    }
  }

  return { titulos }
}

function positiveLevel(level, moneda) {
  const rate = Number(level?.rate)
  const amount = Number(level?.amount)
  if (!Number.isFinite(rate) || !Number.isFinite(amount)) return null
  if (rate <= 0 || amount <= 0) return null
  const max = MAX_TASA[moneda]
  if (max != null && rate > max) return null
  return { rate, amount }
}

function bestLevel(levels, direction) {
  if (levels.length === 0) return null
  return levels.reduce((best, level) => {
    if (level.rate !== best.rate) {
      const better =
        direction === 'desc' ? level.rate > best.rate : level.rate < best.rate
      return better ? level : best
    }
    return level.amount > best.amount ? level : best
  })
}
