import { extraerBcraApiPaginado } from '@/finanzas/compartido/extraccion/bcra.js'
import { logGrupo, logError } from '@/log.js'

const log = logGrupo({
  fuente: 'extraerIndiceCer',
  tipo: 'extraccion',
})

export const BCRA_CER_SERIE = 30
export const BCRA_CER_DESDE = '2002-02-02'

export async function extraerIndiceCer(desde, hasta) {
  try {
    const data = await extraerBcraApiPaginado(BCRA_CER_SERIE, desde, hasta)

    return data.map(item => ({
      fecha: item.fecha,
      valor: item.valor,
    }))
  } catch (error) {
    logError(log, error)
    throw error
  }
}

export function promedioCerAnual(items, anio) {
  const valores = (items || [])
    .filter(item => String(item.fecha).startsWith(`${anio}-`))
    .map(item => item.valor)
    .filter(valor => typeof valor === 'number' && Number.isFinite(valor))

  if (!valores.length) return null

  const suma = valores.reduce((acc, valor) => acc + valor, 0)
  return Math.round((suma / valores.length) * 10000) / 10000
}
