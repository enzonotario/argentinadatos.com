import { mkdir, open, readFile, stat, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import {
  ARCHIVO_AUTOSERVICIOS,
  ARCHIVO_SUPERMERCADOS,
  URL_SERIE_AUTOSERVICIOS,
  URL_SERIE_SUPERMERCADOS,
} from '@/consumo/catalogo.js'
import { descargarAArchivo } from '@/shared/extraction/descargarArchivo.js'

const CACHE_DIR = 'tmp/consumo-cuadros'

async function cacheValido(destino) {
  try {
    const info = await stat(destino)
    if (info.size <= 1000) return false
    const archivo = await open(destino, 'r')
    try {
      const encabezado = Buffer.alloc(8)
      await archivo.read(encabezado, 0, 8, 0)
      const ole =
        encabezado[0] === 0xd0 &&
        encabezado[1] === 0xcf &&
        encabezado[2] === 0x11 &&
        encabezado[3] === 0xe0
      const zip = encabezado[0] === 0x50 && encabezado[1] === 0x4b
      return ole || zip
    } finally {
      await archivo.close()
    }
  } catch {
    return false
  }
}

async function descargarConReintento(url, destino, fetchImpl, intentos = 4) {
  try {
    await unlink(destino)
  } catch {
    // Always refresh: INDEC republishes the same filename each month.
  }

  let ultimoError = null
  for (let intento = 0; intento < intentos; intento++) {
    try {
      if (fetchImpl === fetch) {
        await descargarAArchivo(url, destino)
      } else {
        const respuesta = await fetchImpl(url)
        if (!respuesta.ok) {
          throw new Error(`Download failed ${respuesta.status} for ${url}`)
        }
        const buffer = Buffer.from(await respuesta.arrayBuffer())
        const { writeFile } = await import('node:fs/promises')
        await writeFile(destino, buffer)
      }
      if (await cacheValido(destino)) return
      throw new Error(`Downloaded file is not a workbook: ${url}`)
    } catch (error) {
      ultimoError = error
      await new Promise(resolve => setTimeout(resolve, 800 * (intento + 1)))
    }
  }
  throw ultimoError
}

async function extraerLibro({ url, archivo, fetchImpl, cacheDir }) {
  await mkdir(cacheDir, { recursive: true })
  const destino = join(cacheDir, archivo)
  await descargarConReintento(url, destino, fetchImpl)
  return {
    archivo,
    url,
    buffer: await readFile(destino),
  }
}

export async function extraerLibrosConsumo({
  fetchImpl = fetch,
  cacheDir = CACHE_DIR,
} = {}) {
  const [supermercados, autoservicios] = await Promise.all([
    extraerLibro({
      url: URL_SERIE_SUPERMERCADOS,
      archivo: ARCHIVO_SUPERMERCADOS,
      fetchImpl,
      cacheDir,
    }),
    extraerLibro({
      url: URL_SERIE_AUTOSERVICIOS,
      archivo: ARCHIVO_AUTOSERVICIOS,
      fetchImpl,
      cacheDir,
    }),
  ])
  return { supermercados, autoservicios }
}
