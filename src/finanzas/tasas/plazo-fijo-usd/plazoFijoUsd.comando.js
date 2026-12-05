import { extraerPlazoFijoUsd } from '@/finanzas/tasas/plazo-fijo-usd/extraccion/extraerPlazoFijoUsd.js'
import { guardarPlazoFijoUsd } from '@/finanzas/tasas/plazo-fijo-usd/guardado/guardarPlazoFijoUsd.js'

export async function ejecutarPlazoFijoUsd() {
  try {
    const items = await extraerPlazoFijoUsd()
    await guardarPlazoFijoUsd(items)
  } catch (error) {
    console.error('Error al extraer plazos fijos en dólares', error)
  }
}

export default ejecutarPlazoFijoUsd
