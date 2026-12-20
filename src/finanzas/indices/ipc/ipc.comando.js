import {
  extraerTablasIpc,
  leerClaveIndec,
} from '@/finanzas/indices/ipc/extraccion/extraerIpc.js'
import { extraerPonderacionesIpc } from '@/finanzas/indices/ipc/extraccion/extraerPonderacionesIpc.js'
import { construirIpc } from '@/finanzas/indices/ipc/normalizacion/construirIpc.js'
import { construirSalarios } from '@/finanzas/indices/ipc/normalizacion/construirSalarios.js'
import { escribirRuta } from '@/utils/rutas.js'

export default async function ipcComando({
  env = process.env,
  fetchImpl = fetch,
  ahora = new Date(),
} = {}) {
  const token = leerClaveIndec(env)
  if (!token) {
    console.log(
      'IPC: se omite la extracción porque falta la variable de entorno INDEC_API_KEY',
    )
    return { omitido: true }
  }

  const tablas = await extraerTablasIpc({ env, fetchImpl })
  if (!tablas.ipc.length) {
    throw new Error('INDEC IPC extraction produced no rows')
  }
  if (!tablas.salarios.length) {
    throw new Error('INDEC wage index extraction produced no rows')
  }

  let ponderaciones = null
  try {
    ponderaciones = await extraerPonderacionesIpc({ fetchImpl })
  } catch (error) {
    console.log(
      `IPC: no se pudieron leer las ponderaciones oficiales (${error.message})`,
    )
  }

  const ipc = construirIpc(tablas.ipc, {
    ponderaciones,
    actualizado: ahora.toISOString().slice(0, 10),
  })
  const salarios = construirSalarios(tablas.salarios, {
    actualizado: ahora.toISOString().slice(0, 10),
  })

  const seriesJson = JSON.stringify(ipc.series)
  const seriesMb = seriesJson.length / (1024 * 1024)
  if (seriesMb > 8) {
    throw new Error(
      `IPC series JSON is ${seriesMb.toFixed(2)} MB; split by region before publishing`,
    )
  }

  escribirRuta('/finanzas/indices/ipc', ipc.resumen, true)
  escribirRuta('/finanzas/indices/ipc/series', ipc.series, true)
  escribirRuta('/finanzas/indices/salarios', salarios, true)

  console.log(
    `IPC: ${ipc.resumen.aperturas.length} aperturas, ${ipc.series.length} filas, último ${ipc.resumen.ultimo.periodo}, series ${seriesMb.toFixed(2)} MB`,
  )
  console.log(
    `Salarios: ${salarios.series.length} períodos, último ${salarios.series.at(-1)?.periodo}`,
  )

  return { ipc, salarios }
}
