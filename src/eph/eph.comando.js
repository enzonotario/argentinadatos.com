import {
  extraerCuadroMercado,
  extraerCuadroPobreza,
} from '@/eph/extraccion/extraerCuadrosEph.js'
import {
  extraerMercadoEph,
  extraerPobrezaEph,
  leerClaveIndec,
} from '@/eph/extraccion/extraerEph.js'
import {
  combinarMercado,
  combinarPobreza,
} from '@/eph/normalizacion/combinarEph.js'
import {
  aglomeradosSinMapeo,
  construirMercado,
  construirPobreza,
} from '@/eph/normalizacion/construirEph.js'
import { parsearLibroMercado } from '@/eph/parseo/parsearMercado.js'
import { parsearLibroPobreza } from '@/eph/parseo/parsearPobreza.js'
import { escribirRuta } from '@/utils/rutas.js'

async function filasApiSiHayClave(extractor, { env, fetchImpl }) {
  const token = leerClaveIndec(env)
  if (!token) {
    console.log(
      'EPH: no hay INDEC_API_KEY; el total 31 aglomerados sale de los cuadros oficiales',
    )
    return []
  }

  try {
    return await extractor({ token, fetchImpl })
  } catch (error) {
    console.log(
      `EPH: la API INDEC no respondió (${error.message}); el total 31 aglomerados sale de los cuadros oficiales`,
    )
    return []
  }
}

export async function pobrezaEphComando({
  env = process.env,
  fetchImpl = fetch,
  ahora = new Date(),
  cacheDir,
} = {}) {
  const cuadro = await extraerCuadroPobreza({
    fetchImpl,
    ahora,
    ...(cacheDir ? { cacheDir } : {}),
  })
  const filasCuadro = parsearLibroPobreza(cuadro.buffer)
  const filasApi = await filasApiSiHayClave(extraerPobrezaEph, {
    env,
    fetchImpl,
  })
  const filas = combinarPobreza(filasApi, filasCuadro)
  if (!filas.length) {
    throw new Error('INDEC poverty EPH extraction produced no rows')
  }

  const pobreza = construirPobreza(filas)
  escribirRuta('/eph/pobreza', pobreza.resumen, true)
  escribirRuta('/eph/pobreza/series', pobreza.series, true)

  const sinMapeo = aglomeradosSinMapeo(pobreza.resumen.aglomerados)
  console.log(
    `EPH pobreza: ${pobreza.resumen.aglomerados.length} áreas, ${pobreza.series.length} filas, último ${pobreza.resumen.aglomerados[0]?.ultimo?.periodo}, cuadro ${cuadro.archivo}`,
  )
  if (sinMapeo.length) {
    console.log(
      `EPH pobreza: aglomerados sin departamentos: ${sinMapeo.join(', ')}`,
    )
  }

  return pobreza
}

export async function mercadoEphComando({
  env = process.env,
  fetchImpl = fetch,
  ahora = new Date(),
  cacheDir,
} = {}) {
  const cuadro = await extraerCuadroMercado({
    fetchImpl,
    ahora,
    ...(cacheDir ? { cacheDir } : {}),
  })
  const filasCuadro = parsearLibroMercado(cuadro.buffer)
  const filasApi = await filasApiSiHayClave(extraerMercadoEph, {
    env,
    fetchImpl,
  })
  const filas = combinarMercado(filasApi, filasCuadro)
  if (!filas.length) {
    throw new Error('INDEC labor EPH extraction produced no rows')
  }

  const mercado = construirMercado(filas)
  escribirRuta('/eph/mercado-trabajo', mercado.resumen, true)
  escribirRuta('/eph/mercado-trabajo/series', mercado.series, true)

  const sinMapeo = aglomeradosSinMapeo(mercado.resumen.aglomerados)
  console.log(
    `EPH mercado de trabajo: ${mercado.resumen.aglomerados.length} áreas, ${mercado.series.length} filas, último ${mercado.resumen.aglomerados[0]?.ultimo?.periodo}, cuadro ${cuadro.archivo}`,
  )
  if (sinMapeo.length) {
    console.log(
      `EPH mercado de trabajo: aglomerados sin departamentos: ${sinMapeo.join(', ')}`,
    )
  }

  return mercado
}

export default async function ephComando(opciones = {}) {
  const pobreza = await pobrezaEphComando(opciones)
  const mercado = await mercadoEphComando(opciones)
  return { pobreza, mercado }
}
