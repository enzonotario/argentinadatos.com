import {
  extraerTablasIpi,
  leerClaveIndec,
} from '@/actividad/ipi/extraccion/extraerIpi.js'
import { construirIpi } from '@/actividad/ipi/normalizacion/construirIpi.js'
import { escribirRuta } from '@/utils/rutas.js'

export default async function ipiComando({
  env = process.env,
  fetchImpl = fetch,
  ahora = new Date(),
} = {}) {
  const token = leerClaveIndec(env)
  if (!token) {
    console.log(
      'IPI: se omite la extracción porque falta la variable de entorno INDEC_API_KEY',
    )
    return { omitido: true }
  }

  const tablas = await extraerTablasIpi({ env, fetchImpl })
  if (!tablas.manufacturero.length) {
    throw new Error('INDEC IPI manufacturing extraction produced no rows')
  }
  if (!tablas.minero.length) {
    throw new Error('INDEC IPI mining extraction produced no rows')
  }

  const construido = construirIpi(tablas.manufacturero, tablas.minero, {
    actualizado: ahora.toISOString().slice(0, 10),
  })

  if (!construido.manufacturero.length) {
    throw new Error('INDEC IPI manufacturing normalization produced no rows')
  }
  if (!construido.minero.length) {
    throw new Error('INDEC IPI mining normalization produced no rows')
  }
  if (!construido.manufactureroDivisiones.length) {
    throw new Error(
      'INDEC IPI manufacturing division normalization produced no rows',
    )
  }
  if (!construido.mineroDesglose.length) {
    throw new Error('INDEC IPI mining breakdown normalization produced no rows')
  }

  escribirRuta('/actividad/ipi/manufacturero', construido.manufacturero, true)
  escribirRuta(
    '/actividad/ipi/manufacturero/divisiones',
    construido.manufactureroDivisiones,
    true,
  )
  escribirRuta('/actividad/ipi/minero', construido.minero, true)
  escribirRuta(
    '/actividad/ipi/minero/desglose',
    construido.mineroDesglose,
    true,
  )
  escribirRuta('/actividad/ipi/meta', construido.meta, true)

  const ultimoMan = construido.manufacturero.at(-1)
  const ultimoMin = construido.minero.at(-1)
  console.log(
    `IPI: manufacturero ${construido.manufacturero.length} meses, ${construido.manufactureroDivisiones.length} filas de aperturas, minero ${construido.minero.length} meses, ${construido.mineroDesglose.length} filas de desglose`,
  )
  if (ultimoMan) {
    console.log(
      `IPI manufacturero ${ultimoMan.fecha}: original ${ultimoMan.original}, i.a. ${ultimoMan.variacionInteranual}, m/m desest. ${ultimoMan.variacionMensual}`,
    )
  }
  if (ultimoMin) {
    console.log(
      `IPI minero ${ultimoMin.fecha}: original ${ultimoMin.original}, i.a. ${ultimoMin.variacionInteranual}, m/m desest. ${ultimoMin.variacionMensual}`,
    )
  }

  return construido
}
