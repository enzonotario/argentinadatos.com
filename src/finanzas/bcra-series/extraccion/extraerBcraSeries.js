import { extraerBcraApiPaginado } from '@/finanzas/compartido/extraccion/bcra.js'
import { CONCURRENCIA } from '@/finanzas/bcra-series/catalogo.js'
import { logGrupo, logError } from '@/log.js'

const log = logGrupo({
  fuente: 'extraerBcraSeries',
  tipo: 'extraccion',
})

/**
 * @param {number} idVariable
 * @param {string} desde YYYY-MM-DD
 * @param {string} hasta YYYY-MM-DD
 * @returns {Promise<Array<{fecha: string, valor: number}>>}
 */
export async function extraerSerieBcra(idVariable, desde, hasta) {
  try {
    const detalle = await extraerBcraApiPaginado(idVariable, desde, hasta)

    return (detalle || [])
      .filter(item => item?.fecha != null && item?.valor != null)
      .map(item => ({
        fecha: String(item.fecha).slice(0, 10),
        valor: Number(item.valor),
      }))
      .filter(item => Number.isFinite(item.valor))
  } catch (error) {
    logError(log, error)
    throw error
  }
}

/**
 * Ejecuta tareas con concurrencia acotada.
 * @template T, R
 * @param {T[]} items
 * @param {number} concurrency
 * @param {(item: T, index: number) => Promise<R>} fn
 * @returns {Promise<R[]>}
 */
export async function mapConConcurrencia(
  items,
  concurrency = CONCURRENCIA,
  fn,
) {
  const results = new Array(items.length)
  let next = 0

  async function worker() {
    while (true) {
      const index = next++
      if (index >= items.length) return
      results[index] = await fn(items[index], index)
    }
  }

  const workers = Array.from(
    { length: Math.min(concurrency, Math.max(items.length, 1)) },
    () => worker(),
  )
  await Promise.all(workers)
  return results
}
