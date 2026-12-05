import { escribirRuta } from '@/utils/rutas.js'

export async function guardarPlazoFijoUsd(items) {
  return escribirRuta('/finanzas/tasas/plazoFijoUsd', items)
}
