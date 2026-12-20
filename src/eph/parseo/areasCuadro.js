import {
  areasPublicadasCuadro,
  resolverAreaCuadro,
} from '@/eph/normalizacion/areas.js'
import { esFilaIgnorada, textoCelda } from '@/eph/parseo/valores.js'

export function exigirAreasCuadro(encontradas, etiqueta) {
  const faltantes = areasPublicadasCuadro()
    .filter(area => !encontradas.has(area.id))
    .map(area => `${area.id} ${area.nombre}`)
  if (faltantes.length) {
    throw new Error(
      `${etiqueta} is missing aglomerado names: ${faltantes.join(', ')}`,
    )
  }
}

export function resolverFilaCuadro(nombre, etiqueta) {
  const texto = textoCelda(nombre)
  if (esFilaIgnorada(texto)) return null
  const area = resolverAreaCuadro(texto)
  if (!area) {
    throw new Error(`${etiqueta} has unknown area name: ${texto}`)
  }
  return area
}
