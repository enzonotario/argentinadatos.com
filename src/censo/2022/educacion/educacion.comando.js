import { extraerCuadrosEducacionCenso } from '@/censo/2022/educacion/extraccion/extraerEducacionCenso.js'
import { construirEducacionPublica } from '@/censo/2022/educacion/normalizacion/construirEducacion.js'
import { parsearLibroEducacion } from '@/censo/2022/educacion/parseo/parsearCuadroEducacion.js'
import { leerRuta, escribirRuta } from '@/utils/rutas.js'

export default async function educacionCensoComando() {
  const indiceGeo = leerRuta('/geo/departamentos/indice')
  if (!indiceGeo?.departamentos?.length) {
    throw new Error('Published geo department index is required')
  }

  const extraccion = await extraerCuadrosEducacionCenso()
  const nacional = parsearLibroEducacion(extraccion.nacional)
  const jurisdicciones = extraccion.jurisdicciones.map(item => ({
    id: item.id,
    parseada: parsearLibroEducacion(item.buffer),
  }))

  const publicado = construirEducacionPublica({
    nacional,
    jurisdicciones,
    departamentosGeo: indiceGeo.departamentos,
  })

  escribirRuta('/censo/2022/educacion', publicado.pais, true)
  escribirRuta(
    '/censo/2022/educacion/departamentos',
    publicado.departamentos,
    true,
  )

  console.log(
    `Censo 2022 educación: ${publicado.chequeo.departamentos} departamentos, ${publicado.chequeo.provincias} provincias, país ${publicado.chequeo.pais}`,
  )

  return publicado
}
