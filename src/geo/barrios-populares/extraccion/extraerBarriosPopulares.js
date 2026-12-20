import { mkdir, readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { URL_CSV, URL_GEOJSON } from '@/geo/barrios-populares/catalogo.js'
import { descargarAArchivo } from '@/shared/extraction/descargarArchivo.js'

const CACHE_DIR = 'tmp/renabap'

async function cacheListo(destino, minimo) {
  try {
    const info = await stat(destino)
    return info.size >= minimo
  } catch {
    return false
  }
}

export async function extraerBarriosPopulares() {
  await mkdir(CACHE_DIR, { recursive: true })
  const csvPath = join(CACHE_DIR, 'barrios.csv')
  const geojsonPath = join(CACHE_DIR, 'barrios.geojson')

  if (!(await cacheListo(csvPath, 1000))) {
    await descargarAArchivo(URL_CSV, csvPath)
  }
  if (!(await cacheListo(geojsonPath, 1000))) {
    await descargarAArchivo(URL_GEOJSON, geojsonPath)
  }

  return {
    csv: await readFile(csvPath, 'utf8'),
    geojson: JSON.parse(await readFile(geojsonPath, 'utf8')),
  }
}
