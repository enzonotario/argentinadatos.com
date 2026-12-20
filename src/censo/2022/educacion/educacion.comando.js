import { extraerCuadrosEducacionCenso } from '@/censo/2022/educacion/extraccion/extraerEducacionCenso.js'
import { combinarLibroEducacion } from '@/censo/2022/educacion/normalizacion/combinarEducacion.js'
import { construirEducacionPublica } from '@/censo/2022/educacion/normalizacion/construirEducacion.js'
import { parsearLibroAsistencia } from '@/censo/2022/educacion/parseo/parsearCuadroAsistencia.js'
import { parsearLibroEducacion } from '@/censo/2022/educacion/parseo/parsearCuadroEducacion.js'
import { leerRuta, escribirRuta } from '@/utils/rutas.js'

function parsearJurisdiccion(item) {
  return combinarLibroEducacion(
    parsearLibroAsistencia(item.asistencia),
    parsearLibroEducacion(item.nivel),
  )
}

export default async function educacionCensoComando() {
  const indiceGeo = leerRuta('/geo/departamentos/indice')
  if (!indiceGeo?.departamentos?.length) {
    throw new Error('Published geo department index is required')
  }

  const extraccion = await extraerCuadrosEducacionCenso()
  const nacional = parsearJurisdiccion(extraccion.nacional)
  const jurisdicciones = extraccion.jurisdicciones.map(item => ({
    id: item.id,
    parseada: parsearJurisdiccion(item),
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
