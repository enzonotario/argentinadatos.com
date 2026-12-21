import { escribirRuta } from '@/utils/rutas.js'

export const RUTA_CATALOGO = '/finanzas/bcra/series'

export function rutaSerie(slug) {
  return `${RUTA_CATALOGO}/${slug}`
}

export function guardarSerieBcra(slug, puntos) {
  return escribirRuta(rutaSerie(slug), puntos)
}

export function guardarCatalogoBcra(catalogo) {
  return escribirRuta(RUTA_CATALOGO, catalogo)
}
