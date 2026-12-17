import { extraerBancoDelSolPlazoFijoUsd } from '@/finanzas/tasas/plazo-fijo/extraccion/extraerBancoDelSol.js'
import { extraerBancoProvinciaPlazoFijoUsd } from '@/finanzas/tasas/plazo-fijo/extraccion/extraerBancoProvincia.js'
import { extraerBrubankPlazoFijoUsd } from '@/finanzas/tasas/plazo-fijo/extraccion/extraerBrubank.js'
import { extraerBbvaPlazoFijoUsd } from '@/finanzas/tasas/plazo-fijo/extraccion/extraerBbva.js'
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

    const [bancoDelSol, bancoProvincia, brubank, bbva] = await Promise.all([
      extraerBancoDelSolPlazoFijoUsd(),
      extraerBancoProvinciaPlazoFijoUsd(),
      extraerBrubankPlazoFijoUsd(),
      extraerBbvaPlazoFijoUsd(),
    ])
    if (bancoDelSol) items.push(bancoDelSol)
    if (bancoProvincia) items.push(bancoProvincia)
    if (brubank) items.push(brubank)
    if (bbva) items.push(bbva)

    return items
  } catch (error) {
    logError(log, error)
    return []
  }
}
