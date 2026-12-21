import {
  extraerTablasIcc,
  leerClaveIndec,
} from '@/finanzas/indices/icc/extraccion/extraerIcc.js'
import { construirIcc } from '@/finanzas/indices/icc/normalizacion/construirIcc.js'
import { escribirRuta } from '@/utils/rutas.js'

export default async function iccComando({
  env = process.env,
  fetchImpl = fetch,
  ahora = new Date(),
} = {}) {
  const token = leerClaveIndec(env)
  if (!token) {
    console.log(
      'ICC: se omite la extracción porque falta la variable de entorno INDEC_API_KEY',
    )
    return { omitido: true }
  }

  const tablas = await extraerTablasIcc({ env, fetchImpl })
  if (!tablas.icc.length) {
    throw new Error('INDEC ICC extraction produced no rows')
  }

  const construido = construirIcc(tablas.icc, {
    actualizado: ahora.toISOString().slice(0, 10),
  })

  if (!construido.series.length) {
    throw new Error('INDEC ICC normalization produced no rows')
  }

  escribirRuta('/finanzas/indices/icc', construido.series, true)
  escribirRuta('/finanzas/indices/icc/meta', construido.meta, true)

  const ultimo = construido.meta.ultimoMes
  const delUltimo = construido.series.filter(item => item.fecha === ultimo)
  const general = delUltimo.find(item => item.aperturaId === 'nivel-general')
  console.log(
    `ICC: ${construido.series.length} filas, ${construido.meta.catalogo.length} aperturas, último ${ultimo}`,
  )
  if (general) {
    console.log(
      `ICC ${general.fecha}: ${general.valor}, m/m ${general.variacionMensual}, i.a. ${general.variacionInteranual}`,
    )
  }
  for (const id of ['01', '02', '03']) {
    const fila = delUltimo.find(item => item.aperturaId === id)
    if (fila) {
      console.log(
        `ICC ${fila.apertura} ${fila.fecha}: m/m ${fila.variacionMensual}`,
      )
    }
  }

  return construido
}
