import { extraerLibrosOpex } from '@/comercio-exterior/provincias/extraccion/extraerOpex.js'
import { construirOpex } from '@/comercio-exterior/provincias/normalizacion/construirOpex.js'
import {
  parsearLibroAnexoOpex,
  parsearLibroProductosOpex,
  parsearLibroRubrosOpex,
  parsearLibroTotalesOpex,
} from '@/comercio-exterior/provincias/parseo/parsearOpex.js'
import { escribirRuta } from '@/utils/rutas.js'

function totalAnio(filas, anio) {
  return filas.find(fila => fila.anio === anio && fila.tipo === 'total')
}

export default async function provinciasOpexComando({
  fetchImpl = fetch,
  ahora = new Date(),
} = {}) {
  const libros = await extraerLibrosOpex({ fetchImpl })
  const parseado = {
    totales: parsearLibroTotalesOpex(libros.provincias.buffer),
    rubros: parsearLibroRubrosOpex(libros.rubros.buffer),
    productos: parsearLibroProductosOpex(libros.productos.buffer),
    anexo: parsearLibroAnexoOpex(libros.anexo.buffer),
  }
  const construido = construirOpex(parseado, {
    actualizado: ahora.toISOString().slice(0, 10),
  })

  if (!construido.anual.length) {
    throw new Error('OPEX annual series is empty')
  }
  if (!construido.semestral.length) {
    throw new Error('OPEX semester series is empty')
  }

  escribirRuta('/comercio-exterior/provincias', construido.resumen, true)
  escribirRuta('/comercio-exterior/provincias/anual', construido.anual, true)
  escribirRuta(
    '/comercio-exterior/provincias/semestral',
    construido.semestral,
    true,
  )
  escribirRuta(
    '/comercio-exterior/provincias/destinos',
    construido.destinos,
    true,
  )
  for (const [provinciaId, detalle] of Object.entries(
    construido.productosPorProvincia,
  )) {
    escribirRuta(
      `/comercio-exterior/provincias/${provinciaId}/productos`,
      detalle,
      true,
    )
  }

  const ultimo = construido.resumen.ultimo.anio
  const total = ultimo == null ? null : totalAnio(construido.anual, ultimo)
  console.log(
    `OPEX provincias: ${construido.anual.length} filas anuales, ${construido.semestral.length} semestrales, ${construido.destinos.length} destinos, último año ${ultimo}`,
  )
  if (total) {
    console.log(
      `OPEX ${ultimo}: total nacional ${total.total} USD, provisorio ${total.provisorio}`,
    )
  }
  console.log(`OPEX fuentes: ${libros.urls.provincias} | ${libros.urls.anexo}`)

  return construido
}
