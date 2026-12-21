import { extraerLibroCepal } from '@/actividad/provincias/extraccion/extraerCepal.js'
import { construirVab } from '@/actividad/provincias/normalizacion/construirVab.js'
import { parsearLibroCepal } from '@/actividad/provincias/parseo/parsearCepal.js'
import { escribirRuta } from '@/utils/rutas.js'

export default async function provinciasVabComando({
  fetchImpl = fetch,
  ahora = new Date(),
} = {}) {
  const libro = await extraerLibroCepal({ fetchImpl })
  const parseado = parsearLibroCepal(libro.buffer)
  const construido = construirVab(parseado, {
    actualizado: ahora.toISOString().slice(0, 10),
  })

  if (!construido.vab.length) {
    throw new Error('CEPAL provincial GVA series is empty')
  }
  if (!construido.sectores.length) {
    throw new Error('CEPAL provincial sector series is empty')
  }

  escribirRuta('/actividad/provincias', construido.resumen, true)
  escribirRuta('/actividad/provincias/vab', construido.vab, true)
  escribirRuta('/actividad/provincias/sectores', construido.sectores, true)
  for (const [provinciaId, detalle] of Object.entries(
    construido.ramasPorProvincia,
  )) {
    escribirRuta(`/actividad/provincias/${provinciaId}/ramas`, detalle, true)
  }

  const ultimo = construido.resumen.ultimoAnio
  const total = construido.vab.find(
    fila => fila.anio === ultimo && fila.tipo === 'total',
  )
  console.log(
    `VAB provincias: ${construido.vab.length} filas, ${construido.sectores.length} sectores, último año ${ultimo}, ${construido.resumen.actualizacion}`,
  )
  if (total) {
    console.log(
      `VAB ${ultimo}: total nacional ${total.valor}, variación ${total.variacion}, estado ${total.estado}`,
    )
  }
  console.log(`VAB fuente: ${libro.url}`)

  return construido
}
