import {
  extraerTablasEmae,
  leerClaveIndec,
} from '@/actividad/emae/extraccion/extraerEmae.js'
import { construirEmae } from '@/actividad/emae/normalizacion/construirEmae.js'
import { escribirRuta } from '@/utils/rutas.js'

export default async function emaeComando({
  env = process.env,
  fetchImpl = fetch,
  ahora = new Date(),
} = {}) {
  const token = leerClaveIndec(env)
  if (!token) {
    console.log(
      'EMAE: se omite la extracción porque falta la variable de entorno INDEC_API_KEY',
    )
    return { omitido: true }
  }

  const tablas = await extraerTablasEmae({ env, fetchImpl })
  if (!tablas.general.length) {
    throw new Error('INDEC EMAE general extraction produced no rows')
  }
  if (!tablas.sectores.length) {
    throw new Error('INDEC EMAE sector extraction produced no rows')
  }

  const construido = construirEmae(tablas.general, tablas.sectores, {
    actualizado: ahora.toISOString().slice(0, 10),
  })

  if (!construido.general.length) {
    throw new Error('INDEC EMAE normalization produced no general rows')
  }
  if (!construido.sectores.length) {
    throw new Error('INDEC EMAE normalization produced no sector rows')
  }

  escribirRuta('/actividad/emae', construido.general, true)
  escribirRuta('/actividad/emae/sectores', construido.sectores, true)
  escribirRuta('/actividad/emae/meta', construido.meta, true)

  const ultimo = construido.general.at(-1)
  console.log(
    `EMAE: ${construido.general.length} meses, ${construido.sectores.length} filas sectoriales, último ${construido.meta.ultimoMes}`,
  )
  if (ultimo) {
    console.log(
      `EMAE ${ultimo.fecha}: original ${ultimo.original}, i.a. ${ultimo.variacionInteranual}, m/m desest. ${ultimo.variacionMensual}`,
    )
  }

  return construido
}
