import { extraerLibroIsac } from '@/actividad/isac/extraccion/extraerIsac.js'
import { construirIsac } from '@/actividad/isac/normalizacion/construirIsac.js'
import { parsearLibroIsac } from '@/actividad/isac/parseo/parsearIsac.js'
import { escribirRuta } from '@/utils/rutas.js'

export default async function isacComando({
  fetchImpl = fetch,
  ahora = new Date(),
} = {}) {
  const libro = await extraerLibroIsac({ fetchImpl, ahora })
  const parseado = parsearLibroIsac(libro.buffer)
  const construido = construirIsac(parseado, {
    actualizado: ahora.toISOString().slice(0, 10),
  })

  if (!construido.series.length) {
    throw new Error('INDEC ISAC normalization produced no rows')
  }
  if (!construido.insumos.length) {
    throw new Error('INDEC ISAC inputs normalization produced no rows')
  }

  escribirRuta('/actividad/isac', construido.series, true)
  escribirRuta('/actividad/isac/insumos', construido.insumos, true)
  escribirRuta('/actividad/isac/meta', construido.meta, true)

  const ultimo = construido.series.at(-1)
  console.log(
    `ISAC: ${construido.series.length} meses, ${construido.insumos.length} filas de insumos, ${construido.meta.insumos.length} insumos, fuente ${libro.url}`,
  )
  if (ultimo) {
    console.log(
      `ISAC ${ultimo.fecha}: original ${ultimo.original}, i.a. ${ultimo.variacionInteranual}, m/m desest. ${ultimo.variacionMensual}`,
    )
  }

  return construido
}
