import { extraerCuadrosTrabajoCenso } from '@/censo/2022/trabajo/extraccion/extraerTrabajoCenso.js'
import { construirTrabajoPublico } from '@/censo/2022/trabajo/normalizacion/construirTrabajo.js'
import {
  parsearLibroActividad,
  parsearLibroActividadNacional,
} from '@/censo/2022/trabajo/parseo/parsearCuadroActividad.js'
import {
  parsearLibroPrevision,
  parsearLibroPrevisionNacional,
} from '@/censo/2022/trabajo/parseo/parsearCuadroPrevision.js'
import {
  parsearLibroSalud,
  parsearLibroSaludNacional,
} from '@/censo/2022/trabajo/parseo/parsearCuadroSalud.js'
import { escribirRuta, leerRuta } from '@/utils/rutas.js'

function parsearJurisdiccion(item) {
  return {
    id: item.id,
    actividad: parsearLibroActividad(item.actividad),
    prevision: parsearLibroPrevision(item.prevision),
    salud: parsearLibroSalud(item.salud),
  }
}

function combinarNacional(nacional) {
  const actividad = parsearLibroActividadNacional(nacional.actividad)
  const prevision = parsearLibroPrevisionNacional(nacional.prevision)
  const salud = parsearLibroSaludNacional(nacional.salud)

  const previsionPorId = new Map(
    prevision.provincias.map(item => [item.id, item]),
  )
  const saludPorId = new Map(salud.provincias.map(item => [item.id, item]))

  return {
    pais: {
      actividad: actividad.pais.actividad,
      prevision: prevision.pais.prevision,
      salud: salud.pais.salud,
    },
    provincias: actividad.provincias.map(item => {
      const previsionProvincia = previsionPorId.get(item.id)
      const saludProvincia = saludPorId.get(item.id)
      if (!previsionProvincia || !saludProvincia) {
        throw new Error(`Missing national pension or health row for ${item.id}`)
      }
      return {
        id: item.id,
        actividad: item.actividad,
        prevision: previsionProvincia.prevision,
        salud: saludProvincia.salud,
      }
    }),
  }
}

export default async function trabajoCensoComando() {
  const indiceGeo = leerRuta('/geo/departamentos/indice')
  if (!indiceGeo?.departamentos?.length) {
    throw new Error('Published geo department index is required')
  }

  const extraccion = await extraerCuadrosTrabajoCenso()
  const nacional = combinarNacional(extraccion.nacional)
  const jurisdicciones = extraccion.jurisdicciones.map(parsearJurisdiccion)

  const publicado = construirTrabajoPublico({
    nacional,
    jurisdicciones,
    departamentosGeo: indiceGeo.departamentos,
  })

  escribirRuta('/censo/2022/trabajo', publicado.pais, true)
  escribirRuta(
    '/censo/2022/trabajo/departamentos',
    publicado.departamentos,
    true,
  )

  console.log(
    `Censo 2022 trabajo: ${publicado.chequeo.departamentos} departamentos, ${publicado.chequeo.provincias} provincias, base actividad ${publicado.chequeo.pais}`,
  )

  return publicado
}
