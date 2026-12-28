import { escribirRuta, existeRuta, leerRuta } from '@/utils/rutas.js'

const RUTA_FAL = '/finanzas/fal'

export async function guardarAlternativasFal(payload) {
  return escribirRuta(RUTA_FAL, payload)
}

export function leerAlternativasFal() {
  return existeRuta(RUTA_FAL) ? leerRuta(RUTA_FAL) : null
}
