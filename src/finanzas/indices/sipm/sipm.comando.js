import {
  extraerTablasSipm,
  leerClaveIndec,
} from '@/finanzas/indices/sipm/extraccion/extraerSipm.js'
import { construirSipm } from '@/finanzas/indices/sipm/normalizacion/construirSipm.js'
import { escribirRuta } from '@/utils/rutas.js'

export default async function sipmComando({
  env = process.env,
  fetchImpl = fetch,
  ahora = new Date(),
} = {}) {
  const token = leerClaveIndec(env)
  if (!token) {
    console.log(
      'SIPM: se omite la extracción porque falta la variable de entorno INDEC_API_KEY',
    )
    return { omitido: true }
  }

  const tablas = await extraerTablasSipm({ env, fetchImpl })
  if (!tablas.sipm.length) {
    throw new Error('INDEC SIPM extraction produced no rows')
  }

  const construido = construirSipm(tablas.sipm, {
    actualizado: ahora.toISOString().slice(0, 10),
  })

  if (!construido.general.length) {
    throw new Error('INDEC SIPM normalization produced no general rows')
  }
  if (!construido.aperturas.length) {
    throw new Error('INDEC SIPM normalization produced no breakdown rows')
  }

  escribirRuta('/finanzas/indices/sipm', construido.general, true)
  escribirRuta('/finanzas/indices/sipm/aperturas', construido.aperturas, true)
  escribirRuta(
    '/finanzas/indices/sipm/aperturas/recientes',
    construido.recientes,
    true,
  )
  for (const [aperturaId, serie] of construido.porApertura) {
    escribirRuta(`/finanzas/indices/sipm/aperturas/${aperturaId}`, serie, true)
  }
  escribirRuta('/finanzas/indices/sipm/meta', construido.meta, true)

  const ultimo = construido.meta.ultimoMes
  console.log(
    `SIPM: ${construido.general.length} filas de nivel general, ${construido.aperturas.length} filas de aperturas, ${construido.recientes.length} recientes, ${construido.porApertura.size} series por apertura, último ${ultimo}`,
  )
  for (const fila of construido.general.filter(item => item.fecha === ultimo)) {
    console.log(
      `SIPM ${fila.indice} ${fila.fecha}: ${fila.valor}, m/m ${fila.variacionMensual}, i.a. ${fila.variacionInteranual}`,
    )
  }

  return construido
}
