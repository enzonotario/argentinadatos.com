import {
  extraerTablasComercioExterior,
  leerClaveIndec,
} from '@/comercio-exterior/extraccion/extraerComercioExterior.js'
import { construirComercioExterior } from '@/comercio-exterior/normalizacion/construirComercioExterior.js'
import { escribirRuta } from '@/utils/rutas.js'

function totalAnio(filas, anio, campo) {
  return filas
    .filter(fila => fila.anio === anio)
    .reduce((acc, fila) => acc + fila[campo], 0)
}

export default async function comercioExteriorComando({
  env = process.env,
  fetchImpl = fetch,
  ahora = new Date(),
} = {}) {
  const token = leerClaveIndec(env)
  if (!token) {
    console.log(
      'Comercio exterior: se omite la extracción porque falta la variable de entorno INDEC_API_KEY',
    )
    return { omitido: true }
  }

  const tablas = await extraerTablasComercioExterior({
    env,
    fetchImpl,
    ahora,
  })
  if (!tablas.exportaciones.length) {
    throw new Error('INDEC export extraction produced no rows')
  }
  if (!tablas.importaciones.length) {
    throw new Error('INDEC import extraction produced no rows')
  }

  const construido = construirComercioExterior(tablas, {
    actualizado: ahora.toISOString().slice(0, 10),
  })

  escribirRuta('/comercio-exterior', construido.resumen, true)
  escribirRuta('/comercio-exterior/paises/anual', construido.anual, true)
  escribirRuta('/comercio-exterior/paises/mensual', construido.mensual, true)
  escribirRuta('/comercio-exterior/rubros/anual', construido.rubrosAnual, true)

  for (const [paisId, detalle] of Object.entries(construido.porPais)) {
    escribirRuta(`/comercio-exterior/paises/${paisId}/rubros`, detalle, true)
  }

  const anio = construido.ultimoAnioCompleto
  const exp =
    anio == null ? 0 : totalAnio(construido.anual, anio, 'exportaciones')
  const imp =
    anio == null ? 0 : totalAnio(construido.anual, anio, 'importaciones')
  console.log(
    `Comercio exterior: ${construido.resumen.paises.length} países, ${construido.anual.length} filas anuales, ${construido.mensual.length} mensuales, último ${construido.ultimoPeriodo}`,
  )
  if (anio != null) {
    console.log(
      `Comercio exterior ${anio}: exportaciones ${exp.toFixed(2)} USD, importaciones ${imp.toFixed(2)} USD`,
    )
  }
  if (construido.sinIso.length) {
    console.log(
      `Comercio exterior: códigos sin ISO: ${construido.sinIso.join(', ')}`,
    )
  }

  return construido
}
