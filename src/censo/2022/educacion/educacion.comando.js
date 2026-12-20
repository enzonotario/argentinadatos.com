import {
  METODOLOGIA_EDUCACION,
  METODOLOGIA_EDUCACION_25_MAS,
  POBLACION_BASE,
  POBLACION_BASE_25_MAS,
} from '@/censo/2022/educacion/catalogo.js'
import { extraerCuadrosEducacionCenso } from '@/censo/2022/educacion/extraccion/extraerEducacionCenso.js'
import { combinarLibroEducacion } from '@/censo/2022/educacion/normalizacion/combinarEducacion.js'
import { construirEducacionPublica } from '@/censo/2022/educacion/normalizacion/construirEducacion.js'
import { parsearLibroAsistencia } from '@/censo/2022/educacion/parseo/parsearCuadroAsistencia.js'
import { parsearLibroEducacion } from '@/censo/2022/educacion/parseo/parsearCuadroEducacion.js'
import { parsearLibroNivelActual } from '@/censo/2022/educacion/parseo/parsearCuadroNivelActual.js'
import { leerRuta, escribirRuta } from '@/utils/rutas.js'

function parsearJurisdiccion(item, base) {
  return combinarLibroEducacion(
    parsearLibroAsistencia(item.asistencia),
    parsearLibroNivelActual(item.nivelActual),
    parsearLibroEducacion(item.nivel),
    base,
  )
}

function publicarEducacion({
  nacional,
  jurisdicciones,
  departamentosGeo,
  poblacionBase,
  metodologia,
  rutaPais,
  rutaDepartamentos,
  etiqueta,
}) {
  const publicado = construirEducacionPublica({
    nacional,
    jurisdicciones,
    departamentosGeo,
    poblacionBase,
    metodologia,
  })

  escribirRuta(rutaPais, publicado.pais, true)
  escribirRuta(rutaDepartamentos, publicado.departamentos, true)

  console.log(
    `Censo 2022 educación ${etiqueta}: ${publicado.chequeo.departamentos} departamentos, ${publicado.chequeo.provincias} provincias, país ${publicado.chequeo.pais}`,
  )

  return publicado
}

export default async function educacionCensoComando() {
  const indiceGeo = leerRuta('/geo/departamentos/indice')
  if (!indiceGeo?.departamentos?.length) {
    throw new Error('Published geo department index is required')
  }

  const extraccion = await extraerCuadrosEducacionCenso()

  const nacional = parsearJurisdiccion(extraccion.nacional, '5-mas')
  const jurisdicciones = extraccion.jurisdicciones.map(item => ({
    id: item.id,
    parseada: parsearJurisdiccion(item, '5-mas'),
  }))
  const publicado = publicarEducacion({
    nacional,
    jurisdicciones,
    departamentosGeo: indiceGeo.departamentos,
    poblacionBase: POBLACION_BASE,
    metodologia: METODOLOGIA_EDUCACION,
    rutaPais: '/censo/2022/educacion',
    rutaDepartamentos: '/censo/2022/educacion/departamentos',
    etiqueta: '5+',
  })

  const nacional25 = parsearJurisdiccion(extraccion.nacional, '25-mas')
  const jurisdicciones25 = extraccion.jurisdicciones.map(item => ({
    id: item.id,
    parseada: parsearJurisdiccion(item, '25-mas'),
  }))
  const publicado25 = publicarEducacion({
    nacional: nacional25,
    jurisdicciones: jurisdicciones25,
    departamentosGeo: indiceGeo.departamentos,
    poblacionBase: POBLACION_BASE_25_MAS,
    metodologia: METODOLOGIA_EDUCACION_25_MAS,
    rutaPais: '/censo/2022/educacion/25-y-mas',
    rutaDepartamentos: '/censo/2022/educacion/25-y-mas/departamentos',
    etiqueta: '25+',
  })

  return { cincoMas: publicado, veinticincoMas: publicado25 }
}
