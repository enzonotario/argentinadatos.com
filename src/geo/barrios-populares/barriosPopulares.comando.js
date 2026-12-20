import { extraerBarriosPopulares } from '@/geo/barrios-populares/extraccion/extraerBarriosPopulares.js'
import { construirBarriosPublicos } from '@/geo/barrios-populares/normalizacion/construirBarrios.js'
import { escribirRuta, leerRuta } from '@/utils/rutas.js'

export default async function barriosPopularesComando() {
  const indiceGeo = leerRuta('/geo/departamentos/indice')
  const departamentosGeojson = leerRuta('/geo/departamentos')
  if (!indiceGeo?.departamentos?.length) {
    throw new Error('Published geo department index is required')
  }
  if (!departamentosGeojson?.features?.length) {
    throw new Error('Published department geometry is required')
  }

  const fuentes = await extraerBarriosPopulares()
  const publicado = construirBarriosPublicos({
    csv: fuentes.csv,
    geojson: fuentes.geojson,
    departamentosGeo: indiceGeo.departamentos,
    departamentosGeojson,
  })

  if (publicado.unmatched) {
    throw new Error(
      `RENABAP unmatched barrios: ${publicado.unmatched} of ${publicado.totalFuente}`,
    )
  }

  escribirRuta('/geo/barrios-populares', publicado.resumen, true)
  escribirRuta('/geo/barrios-populares/puntos', publicado.puntos, true)

  console.log(
    `RENABAP: ${publicado.resumen.pais.barrios} barrios, ${publicado.resumen.pais.familias} familias, unmatched ${publicado.unmatched}`,
  )

  return publicado
}
