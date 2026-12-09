import { extraerBancoDelSolPlazoFijoUsd } from '@/finanzas/tasas/plazo-fijo/extraccion/extraerBancoDelSol.js'
import { extraerBancoProvinciaPlazoFijoUsd } from '@/finanzas/tasas/plazo-fijo/extraccion/extraerBancoProvincia.js'
import { logGrupo, logError } from '@/log.js'

const log = logGrupo({
  fuente: 'extraerPlazoFijoUsd',
  tipo: 'extraccion',
})

/**
 * Plazos fijos en dólares (Banca Individuos / personas).
 * @returns {Promise<Array<object>>}
 */
export async function extraerPlazoFijoUsd() {
  try {
    const items = []

    const [bancoDelSol, bancoProvincia] = await Promise.all([
      extraerBancoDelSolPlazoFijoUsd(),
      extraerBancoProvinciaPlazoFijoUsd(),
    ])
    if (bancoDelSol) items.push(bancoDelSol)
    if (bancoProvincia) items.push(bancoProvincia)

    return items
  } catch (error) {
    logError(log, error)
    return []
  }
}
