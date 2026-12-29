import {
  FUENTES_ENCUESTAS,
  LICENCIA_WIKIPEDIA,
  rutaEncuestas,
} from '@/elecciones/encuestas.js'
import {
  extraerWikipedia,
  permalinkWikipedia,
} from '@/elecciones/extraccion/extraerWikipedia.js'
import { parsearEncuestas } from '@/elecciones/parseo/parsearEncuestas.js'
import { leerRutaSiExiste, publicarAislado } from '@/utils/publicarAislado.js'

const MINIMO_RESPECTO_PREVIO = 0.8

export function verificarEncuestas(nuevas, previas) {
  if (!nuevas.length) throw new Error('No polls were parsed')
  const anteriores = previas?.encuestas?.length ?? 0
  if (nuevas.length < anteriores * MINIMO_RESPECTO_PREVIO) {
    throw new Error(
      `Only ${nuevas.length} polls parsed, ${anteriores} were published`,
    )
  }
}

export async function encuestasEleccionComando(
  origen,
  { extraer = extraerWikipedia, ahora = new Date() } = {},
) {
  const nombre = `Encuestas ${origen.eleccionId}`
  return publicarAislado(nombre, async () => {
    const hoy = ahora.toISOString().slice(0, 10)
    const articulo = await extraer(origen.pagina)
    if (!articulo.secciones.some(s => /^opinion poll/i.test(s.line))) {
      throw new Error(`${origen.pagina} has no opinion polls section`)
    }
    const { encuestas, informe } = parsearEncuestas(articulo.wikitexto, { hoy })

    for (const seccion of informe.tablasIgnoradas) {
      console.warn(`${nombre}: tabla ignorada en "${seccion}"`)
    }
    for (const item of informe.omitidas) {
      console.warn(`${nombre}: fila omitida ${item.fila}: ${item.motivo}`)
    }
    for (const item of informe.ventajas) {
      console.warn(
        `${nombre}: ventaja distinta en ${item.id}: publicada ${item.publicada}, calculada ${item.calculada}`,
      )
    }

    const ruta = rutaEncuestas(origen.eleccionId)
    const previas = leerRutaSiExiste(ruta)
    verificarEncuestas(encuestas, previas)

    const contenido = {
      eleccionId: origen.eleccionId,
      fuente: {
        nombre: `Wikipedia — ${articulo.titulo}`,
        url: permalinkWikipedia(articulo.titulo, articulo.revision),
        revision: articulo.revision,
        consultado: hoy,
      },
      licencia: LICENCIA_WIKIPEDIA,
      actualizado: hoy,
      encuestas,
    }
    console.log(
      `${nombre}: ${encuestas.length} encuestas, ${informe.omitidas.length} omitidas, ${informe.eventos.length} eventos, ${informe.ventajas.length} ventajas distintas`,
    )

    // Keep the published file when the same revision yields the same polls.
    const sinCambios =
      previas?.fuente?.revision === articulo.revision &&
      JSON.stringify(previas.encuestas) === JSON.stringify(encuestas)
    return {
      resultado: { id: origen.eleccionId, total: encuestas.length, informe },
      rutas: sinCambios ? [] : [[ruta, contenido]],
    }
  })
}

export default async function encuestasComando({
  extraer = extraerWikipedia,
  ahora = new Date(),
  fuentes = FUENTES_ENCUESTAS,
} = {}) {
  const resultados = []
  for (const origen of fuentes) {
    resultados.push(await encuestasEleccionComando(origen, { extraer, ahora }))
  }
  return resultados
}
