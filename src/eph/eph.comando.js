import {
  extraerMercadoEph,
  extraerPobrezaEph,
  leerClaveIndec,
} from '@/eph/extraccion/extraerEph.js'
import {
  aglomeradosSinMapeo,
  construirMercado,
  construirPobreza,
} from '@/eph/normalizacion/construirEph.js'
import { escribirRuta } from '@/utils/rutas.js'

function omitirSiFaltaClave(env) {
  const token = leerClaveIndec(env)
  if (token) return token
  console.log(
    'EPH: se omite la extracción porque falta la variable de entorno INDEC_API_KEY',
  )
  return ''
}

export async function pobrezaEphComando({
  env = process.env,
  fetchImpl = fetch,
} = {}) {
  const token = omitirSiFaltaClave(env)
  if (!token) return { omitido: true }

  const filas = await extraerPobrezaEph({ token, fetchImpl })
  if (!filas.length) {
    throw new Error('INDEC poverty EPH extraction produced no rows')
  }

  const pobreza = construirPobreza(filas)
  escribirRuta('/eph/pobreza', pobreza.resumen, true)
  escribirRuta('/eph/pobreza/series', pobreza.series, true)

  const sinMapeo = aglomeradosSinMapeo(pobreza.resumen.aglomerados)
  console.log(
    `EPH pobreza: ${pobreza.resumen.aglomerados.length} áreas, ${pobreza.series.length} filas, último ${pobreza.resumen.aglomerados[0]?.ultimo?.periodo}`,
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
} = {}) {
  const token = omitirSiFaltaClave(env)
  if (!token) return { omitido: true }

  const filas = await extraerMercadoEph({ token, fetchImpl })
  if (!filas.length) {
    throw new Error('INDEC labor EPH extraction produced no rows')
  }

  const mercado = construirMercado(filas)
  escribirRuta('/eph/mercado-trabajo', mercado.resumen, true)
  escribirRuta('/eph/mercado-trabajo/series', mercado.series, true)

  const sinMapeo = aglomeradosSinMapeo(mercado.resumen.aglomerados)
  console.log(
    `EPH mercado de trabajo: ${mercado.resumen.aglomerados.length} áreas, ${mercado.series.length} filas, último ${mercado.resumen.aglomerados[0]?.ultimo?.periodo}`,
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
  if (pobreza?.omitido) return pobreza
  const mercado = await mercadoEphComando(opciones)
  return { pobreza, mercado }
}
