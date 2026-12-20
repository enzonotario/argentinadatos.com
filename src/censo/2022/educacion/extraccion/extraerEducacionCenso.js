import { mkdir, open, readFile, stat, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import {
  JURISDICCIONES,
  URL_CUADRO_NACIONAL,
  URL_CUADRO_NACIONAL_ASISTENCIA,
  URL_CUADRO_NACIONAL_NIVEL_ACTUAL,
  archivoCuadroAsistencia,
  archivoCuadroNivelActual,
  urlCuadroJurisdiccion,
} from '@/censo/2022/educacion/catalogo.js'
import { descargarAArchivo } from '@/shared/extraction/descargarArchivo.js'

const CACHE_DIR = 'tmp/censo-2022-educacion'

async function cacheValido(destino) {
  try {
    const info = await stat(destino)
    if (info.size <= 1000) return false
    const archivo = await open(destino, 'r')
    try {
      const encabezado = Buffer.alloc(2)
      await archivo.read(encabezado, 0, 2, 0)
      return encabezado[0] === 0x50 && encabezado[1] === 0x4b
    } finally {
      await archivo.close()
    }
  } catch {
    return false
  }
}

async function descargarConReintento(url, destino, intentos = 4) {
  if (await cacheValido(destino)) return
  try {
    await unlink(destino)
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

async function leerCuadroNacional(url, archivo) {
  const destino = join(CACHE_DIR, archivo)
  await descargarConReintento(url, destino)
  return readFile(destino)
}

export async function extraerCuadrosEducacionCenso() {
  await mkdir(CACHE_DIR, { recursive: true })

  const nacional = {
    asistencia: await leerCuadroNacional(
      URL_CUADRO_NACIONAL_ASISTENCIA,
      'c2022_tp_educacion_c1.xlsx',
    ),
    nivelActual: await leerCuadroNacional(
      URL_CUADRO_NACIONAL_NIVEL_ACTUAL,
      'c2022_tp_educacion_c2.xlsx',
    ),
    nivel: await leerCuadroNacional(
      URL_CUADRO_NACIONAL,
      'c2022_tp_educacion_c3.xlsx',
    ),
  }

  const jurisdicciones = []
  for (const jurisdiccion of JURISDICCIONES) {
    jurisdicciones.push({
      id: jurisdiccion.id,
      asistencia: await leerCuadro(
        archivoCuadroAsistencia(jurisdiccion.archivo),
      ),
      nivelActual: await leerCuadro(
        archivoCuadroNivelActual(jurisdiccion.archivo),
      ),
      nivel: await leerCuadro(jurisdiccion.archivo),
    })
  }

  return { nacional, jurisdicciones }
}
