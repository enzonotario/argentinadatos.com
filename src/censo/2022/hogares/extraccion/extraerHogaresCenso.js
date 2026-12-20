import { mkdir, open, readFile, stat, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import {
  JURISDICCIONES,
  archivoCuadroJurisdiccion,
  archivoCuadroNacional,
  urlCuadro,
} from '@/censo/2022/hogares/catalogo.js'
import { descargarAArchivo } from '@/shared/extraction/descargarArchivo.js'

const CACHE_DIR = 'tmp/censo-2022-hogares'
const CUADROS = [2, 3, 4, 7]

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
  await descargarConReintento(urlCuadro(archivo), destino)
  return readFile(destino)
}

export async function extraerCuadrosHogaresCenso() {
  await mkdir(CACHE_DIR, { recursive: true })

  const nacional = {}
  for (const cuadro of CUADROS) {
    nacional[cuadro] = await leerCuadro(archivoCuadroNacional(cuadro))
  }

  const jurisdicciones = []
  for (const jurisdiccion of JURISDICCIONES) {
    const cuadros = {}
    for (const cuadro of CUADROS) {
      cuadros[cuadro] = await leerCuadro(
        archivoCuadroJurisdiccion(jurisdiccion, cuadro),
      )
    }
    jurisdicciones.push({ id: jurisdiccion.id, cuadros })
  }

  return { nacional, jurisdicciones }
}
