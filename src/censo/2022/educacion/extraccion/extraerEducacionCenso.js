import { mkdir, readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import {
  JURISDICCIONES,
  URL_CUADRO_NACIONAL,
  urlCuadroJurisdiccion,
} from '@/censo/2022/educacion/catalogo.js'
import { descargarAArchivo } from '@/shared/extraction/descargarArchivo.js'

const CACHE_DIR = 'tmp/censo-2022-educacion'

async function descargarConReintento(url, destino, intentos = 4) {
  try {
    const info = await stat(destino)
    if (info.size > 1000) return
  } catch {
    // Cache miss: download the official workbook.
  }

  let ultimoError = null
  for (let intento = 0; intento < intentos; intento++) {
    try {
      await descargarAArchivo(url, destino)
      return
    } catch (error) {
      ultimoError = error
      await new Promise(resolve => setTimeout(resolve, 800 * (intento + 1)))
    }
  }

  throw ultimoError
}

export async function extraerCuadrosEducacionCenso() {
  await mkdir(CACHE_DIR, { recursive: true })
  const nacionalPath = join(CACHE_DIR, 'c2022_tp_educacion_c3.xlsx')
  await descargarConReintento(URL_CUADRO_NACIONAL, nacionalPath)

  const jurisdicciones = []
  for (const jurisdiccion of JURISDICCIONES) {
    const destino = join(CACHE_DIR, jurisdiccion.archivo)
    await descargarConReintento(
      urlCuadroJurisdiccion(jurisdiccion.archivo),
      destino,
    )
    jurisdicciones.push({
      id: jurisdiccion.id,
      archivo: jurisdiccion.archivo,
      buffer: await readFile(destino),
    })
  }

  return {
    nacional: await readFile(nacionalPath),
    jurisdicciones,
  }
}
