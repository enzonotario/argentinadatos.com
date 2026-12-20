import { extraerLibroPreciosPromedio } from '@/finanzas/indices/ipc/precios-promedio/extraccion/extraerPreciosPromedio.js'
import { construirPreciosPromedio } from '@/finanzas/indices/ipc/precios-promedio/normalizacion/construirPreciosPromedio.js'
import { parsearLibroPreciosPromedio } from '@/finanzas/indices/ipc/precios-promedio/parseo/parsearPreciosPromedio.js'
import { escribirRuta } from '@/utils/rutas.js'

export default async function preciosPromedioComando({
  fetchImpl = fetch,
  ahora = new Date(),
} = {}) {
  const libro = await extraerLibroPreciosPromedio({ fetchImpl })
  const parseado = parsearLibroPreciosPromedio(libro.buffer)
  const construido = construirPreciosPromedio(parseado, {
    actualizado: ahora.toISOString().slice(0, 10),
  })

  const seriesJson = JSON.stringify(construido.series)
  const seriesMb = seriesJson.length / (1024 * 1024)
  if (seriesMb > 3) {
    throw new Error(
      `IPC average price series JSON is ${seriesMb.toFixed(2)} MB; split by region before publishing`,
    )
  }

  escribirRuta(
    '/finanzas/indices/ipc/precios-promedio',
    construido.resumen,
    true,
  )
  escribirRuta(
    '/finanzas/indices/ipc/precios-promedio/series',
    construido.series,
    true,
  )

  console.log(
    `Precios promedio IPC: ${construido.resumen.productos.length} productos, ${construido.series.length} filas, último ${construido.resumen.ultimo.periodo}, series ${seriesMb.toFixed(2)} MB`,
  )

  return construido
}
