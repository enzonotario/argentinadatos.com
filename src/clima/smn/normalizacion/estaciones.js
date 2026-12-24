import { ALIAS_ESTACION } from '@/clima/smn/catalogo.js'
import { COORDENADAS_MANUALES } from '@/clima/smn/normalizacion/coordenadasManuales.js'
import { claveEstacion, slugEstacion } from '@/clima/smn/normalizacion/texto.js'

/**
 * @param {object[]} catalogo parsed station catalog
 */
export function indexarCatalogo(catalogo) {
  const porClave = new Map()
  const porSlug = new Map()

  for (const fila of catalogo || []) {
    const clave = claveEstacion(fila.estacion)
    const slug = slugEstacion(fila.estacion)
    const item = { ...fila, slug, clave }
    if (clave && !porClave.has(clave)) porClave.set(clave, item)
    if (slug && !porSlug.has(slug)) porSlug.set(slug, item)
  }

  return { porClave, porSlug, catalogo: catalogo || [] }
}

/**
 * Resolve a published station name against the catalog.
 * @param {string} nombre
 * @param {ReturnType<typeof indexarCatalogo>} indice
 */
export function resolverEstacion(nombre, indice) {
  const claveOriginal = claveEstacion(nombre)
  const clave = ALIAS_ESTACION[claveOriginal] || claveOriginal
  const exacta = indice?.porClave?.get(clave)
  if (exacta) {
    return {
      slug: exacta.slug,
      estacionCatalogo: exacta.estacion,
      provincia: exacta.provincia ?? null,
      lat: exacta.lat ?? null,
      lon: exacta.lon ?? null,
      altitud: exacta.altitud ?? null,
      numero: exacta.numero ?? null,
      oaci: exacta.oaci ?? null,
    }
  }

  const slug = slugEstacion(nombre)
  const manual = COORDENADAS_MANUALES[slug]
  return {
    slug,
    estacionCatalogo: null,
    provincia: manual?.provincia ?? null,
    lat: manual?.lat ?? null,
    lon: manual?.lon ?? null,
    altitud: null,
    numero: null,
    oaci: null,
  }
}

/**
 * Catalog rows ready for /v1/clima/estaciones.
 * @param {object[]} catalogo
 */
export function construirCatalogoPublico(catalogo) {
  return (catalogo || []).map(fila => ({
    estacion: fila.estacion,
    slug: slugEstacion(fila.estacion),
    provincia: fila.provincia ?? null,
    lat: fila.lat ?? null,
    lon: fila.lon ?? null,
    altitud: fila.altitud ?? null,
    numero: fila.numero ?? null,
    oaci: fila.oaci ?? null,
  }))
}
