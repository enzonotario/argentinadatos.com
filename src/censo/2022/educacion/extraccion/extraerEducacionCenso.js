import { mkdir, readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import {
  JURISDICCIONES,
  URL_CUADRO_NACIONAL,
  URL_CUADRO_NACIONAL_ASISTENCIA,
  archivoCuadroAsistencia,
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

async function leerCuadro(archivo) {
  const destino = join(CACHE_DIR, archivo)
  await descargarConReintento(urlCuadroJurisdiccion(archivo), destino)
  return readFile(destino)
}

export async function extraerCuadrosEducacionCenso() {
  await mkdir(CACHE_DIR, { recursive: true })

  const nacional = {
    asistencia: await (async () => {
      const destino = join(CACHE_DIR, 'c2022_tp_educacion_c1.xlsx')
      await descargarConReintento(URL_CUADRO_NACIONAL_ASISTENCIA, destino)
      return readFile(destino)
    })(),
    nivel: await (async () => {
      const destino = join(CACHE_DIR, 'c2022_tp_educacion_c3.xlsx')
      await descargarConReintento(URL_CUADRO_NACIONAL, destino)
      return readFile(destino)
    })(),
  }

  const jurisdicciones = []
  for (const jurisdiccion of JURISDICCIONES) {
    jurisdicciones.push({
      id: jurisdiccion.id,
      asistencia: await leerCuadro(
        archivoCuadroAsistencia(jurisdiccion.archivo),
      ),
      nivel: await leerCuadro(jurisdiccion.archivo),
    })
  }

  return { nacional, jurisdicciones }
}
