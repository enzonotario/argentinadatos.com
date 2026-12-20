import {
  extraerTablasCanastas,
  leerClaveIndec,
} from '@/finanzas/indices/canastas/extraccion/extraerCanastas.js'
import {
  construirCanastas,
  construirCrianza,
} from '@/finanzas/indices/canastas/normalizacion/construirCanastas.js'
import { escribirRuta } from '@/utils/rutas.js'

export default async function canastasComando({
  env = process.env,
  fetchImpl = fetch,
  ahora = new Date(),
} = {}) {
  const token = leerClaveIndec(env)
  if (!token) {
    console.log(
      'Canastas: se omite la extracción porque falta la variable de entorno INDEC_API_KEY',
    )
    return { omitido: true }
  }

  const tablas = await extraerTablasCanastas({ env, fetchImpl })
  if (!tablas.canastas.length) {
    throw new Error('INDEC CBA/CBT extraction produced no rows')
  }
  if (!tablas.crianza.length) {
    throw new Error('INDEC child-rearing basket extraction produced no rows')
  }

  const actualizado = ahora.toISOString().slice(0, 10)
  const canastas = construirCanastas(tablas.canastas, { actualizado })
  const crianza = construirCrianza(tablas.crianza)

  if (!canastas.series.length) {
    throw new Error(
      'INDEC CBA/CBT normalization produced no adult-equivalent rows',
    )
  }
  if (!canastas.hogares.length) {
    throw new Error('INDEC CBA/CBT normalization produced no household rows')
  }
  if (!crianza.series.length) {
    throw new Error('INDEC child-rearing basket normalization produced no rows')
  }

  escribirRuta('/finanzas/indices/canastas', canastas.series, true)
  escribirRuta('/finanzas/indices/canastas/meta', canastas.meta, true)
  escribirRuta('/finanzas/indices/canastas/hogares', canastas.hogares, true)
  escribirRuta('/finanzas/indices/canasta-crianza', crianza.series, true)

  const ultimoAdulto = canastas.series.at(-1)
  const ultimoHogar2 = canastas.hogares
    .filter(fila => fila.hogar === 'hogar-2')
    .at(-1)
  const ultimoCrianza = crianza.series.filter(
    fila => fila.fecha === crianza.series.at(-1)?.fecha,
  )

  console.log(
    `Canastas: ${canastas.meta.regiones.length} regiones, ${canastas.series.length} filas adulto equivalente, ${canastas.hogares.length} filas de hogares, última ${canastas.meta.ultimo.fecha}`,
  )
  if (ultimoAdulto) {
    console.log(
      `Canastas ${ultimoAdulto.region} ${ultimoAdulto.fecha}: CBA ${ultimoAdulto.cba}, CBT ${ultimoAdulto.cbt}`,
    )
  }
  if (ultimoHogar2) {
    console.log(
      `Canastas hogar 2 ${ultimoHogar2.fecha}: CBA ${ultimoHogar2.cba}, CBT ${ultimoHogar2.cbt}`,
    )
  }
  console.log(
    `Canasta de crianza: ${crianza.series.length} filas, última ${crianza.series.at(-1)?.fecha}`,
  )
  if (ultimoCrianza.length) {
    console.log(
      `Canasta de crianza ${ultimoCrianza[0].fecha}: ${ultimoCrianza
        .map(fila => `${fila.tramo} ${fila.total}`)
        .join(', ')}`,
    )
  }

  return { canastas, crianza }
}
