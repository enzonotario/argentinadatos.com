import { extraerCuadrosPoblacionCenso } from '@/censo/2022/poblacion/extraccion/extraerPoblacionCenso.js'
import { construirPoblacionPublica } from '@/censo/2022/poblacion/normalizacion/construirPoblacion.js'
import { parsearLibroDensidad } from '@/censo/2022/poblacion/parseo/parsearCuadroDensidad.js'
import { parsearLibroEdad } from '@/censo/2022/poblacion/parseo/parsearCuadroEdad.js'
import { parsearLibroPoblacion } from '@/censo/2022/poblacion/parseo/parsearCuadroPoblacion.js'
import { parsearLibroSexo } from '@/censo/2022/poblacion/parseo/parsearCuadroSexo.js'
import { parsearLibroViviendas } from '@/censo/2022/poblacion/parseo/parsearCuadroViviendas.js'
import { escribirRuta, leerRuta } from '@/utils/rutas.js'

function parsearJurisdiccion(item) {
  return {
    id: item.id,
    poblacion: parsearLibroPoblacion(item.poblacion),
    densidad: parsearLibroDensidad(item.densidad),
    sexo: parsearLibroSexo(item.sexo),
    edad: parsearLibroEdad(item.edad),
    viviendas: parsearLibroViviendas(item.viviendas),
  }
}

export default async function poblacionCensoComando() {
  const indiceGeo = leerRuta('/geo/departamentos/indice')
  if (!indiceGeo?.departamentos?.length) {
    throw new Error('Published geo department index is required')
  }

  const extraccion = await extraerCuadrosPoblacionCenso()
  const nacional = parsearJurisdiccion({ id: '00', ...extraccion.nacional })
  const jurisdicciones = extraccion.jurisdicciones.map(parsearJurisdiccion)

  const publicado = construirPoblacionPublica({
    nacional,
    jurisdicciones,
    departamentosGeo: indiceGeo.departamentos,
  })

  escribirRuta('/censo/2022/poblacion', publicado.pais, true)
  escribirRuta(
    '/censo/2022/poblacion/departamentos',
    publicado.departamentos,
    true,
  )

  console.log(
    `Censo 2022 población: ${publicado.chequeo.departamentos} departamentos, ${publicado.chequeo.provincias} provincias, país ${publicado.chequeo.pais}`,
  )

  return publicado
}
