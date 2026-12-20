import { extraerCuadrosHogaresCenso } from '@/censo/2022/hogares/extraccion/extraerHogaresCenso.js'
import {
  combinarJurisdiccion,
  construirServiciosPublicos,
} from '@/censo/2022/hogares/normalizacion/construirServicios.js'
import { parsearLibroAgua } from '@/censo/2022/hogares/parseo/parsearCuadroAgua.js'
import { parsearLibroCloacas } from '@/censo/2022/hogares/parseo/parsearCuadroCloacas.js'
import {
  parsearLibroGas,
  parsearLibroGasNacional,
} from '@/censo/2022/hogares/parseo/parsearCuadroGas.js'
import { parsearLibroInternet } from '@/censo/2022/hogares/parseo/parsearCuadroInternet.js'
import { escribirRuta, leerRuta } from '@/utils/rutas.js'

function parsearJurisdiccion(cuadros) {
  return combinarJurisdiccion({
    agua: parsearLibroAgua(cuadros[2]),
    cloacas: parsearLibroCloacas(cuadros[3]),
    gas: parsearLibroGas(cuadros[4]),
    internet: parsearLibroInternet(cuadros[7]),
  })
}

export default async function hogaresCensoComando() {
  const indiceGeo = leerRuta('/geo/departamentos/indice')
  if (!indiceGeo?.departamentos?.length) {
    throw new Error('Published geo department index is required')
  }

  const extraccion = await extraerCuadrosHogaresCenso()
  const nacionalAgua = parsearLibroAgua(extraccion.nacional[2])
  const nacionalCloacas = parsearLibroCloacas(extraccion.nacional[3])
  const nacionalGas = parsearLibroGasNacional(extraccion.nacional[4])
  const nacionalInternet = parsearLibroInternet(extraccion.nacional[7])

  if (
    nacionalAgua.jurisdiccion.total !== nacionalGas.jurisdiccion.total ||
    nacionalCloacas.jurisdiccion.total !== nacionalGas.jurisdiccion.total ||
    nacionalInternet.jurisdiccion.total !== nacionalGas.jurisdiccion.total
  ) {
    throw new Error('National household totals differ across cuadros')
  }

  const nacional = {
    total: nacionalGas.jurisdiccion.total,
    indicadores: {
      'agua-red': nacionalAgua.jurisdiccion.indicadores['agua-red'],
      cloacas: nacionalCloacas.jurisdiccion.indicadores.cloacas,
      'gas-red': nacionalGas.jurisdiccion.indicadores['gas-red'],
      internet: nacionalInternet.jurisdiccion.indicadores.internet,
      computadora: nacionalInternet.jurisdiccion.indicadores.computadora,
    },
  }

  const jurisdicciones = extraccion.jurisdicciones.map(item => ({
    id: item.id,
    ...parsearJurisdiccion(item.cuadros),
  }))

  const publicado = construirServiciosPublicos({
    nacional,
    jurisdicciones,
    departamentosGeo: indiceGeo.departamentos,
  })

  escribirRuta('/censo/2022/hogares/servicios', publicado.pais, true)
  escribirRuta(
    '/censo/2022/hogares/servicios/departamentos',
    publicado.departamentos,
    true,
  )

  console.log(
    `Censo 2022 hogares servicios: ${publicado.chequeo.departamentos} departamentos, ${publicado.chequeo.provincias} provincias, país ${publicado.chequeo.pais}`,
  )

  return publicado
}
