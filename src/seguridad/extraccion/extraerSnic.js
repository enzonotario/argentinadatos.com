import { createReadStream } from 'node:fs'
import { createInterface } from 'node:readline'
import { join } from 'node:path'
import {
  crearDirectorioTemporal,
  descargarAArchivo,
  fechaHttpAIso,
  obtenerMetadatosRemotos,
} from '@/shared/extraction/descargarArchivo.js'
import { filaAObjeto, parsearLineaCsv } from '@/seguridad/parseo/parsearCsv.js'

export const URL_SNIC_DEPARTAMENTOS =
  'https://cloud-snic.minseg.gob.ar/Bases/SNIC/snic-departamentos-anual.csv'

export async function metadatosSnicDepartamentos() {
  const meta = await obtenerMetadatosRemotos(URL_SNIC_DEPARTAMENTOS)
  return {
    ...meta,
    actualizado: fechaHttpAIso(meta.lastModified),
  }
}

export async function descargarSnicDepartamentos() {
  const dir = await crearDirectorioTemporal('argentinadatos-snic-')
  const destino = join(dir, 'snic-departamentos-anual.csv')
  const descarga = await descargarAArchivo(URL_SNIC_DEPARTAMENTOS, destino)

  return {
    destino,
    actualizado: fechaHttpAIso(descarga.lastModified),
    etag: descarga.etag,
  }
}

export async function recorrerCsvSnic(rutaArchivo, onFila) {
  const stream = createReadStream(rutaArchivo, { encoding: 'utf8' })
  const lector = createInterface({ input: stream, crlfDelay: Infinity })
  let encabezados = null
  let filas = 0

  for await (const linea of lector) {
    if (!linea.trim()) continue
    const celdas = parsearLineaCsv(linea.replace(/^\uFEFF/, ''), ';')

    if (!encabezados) {
      encabezados = celdas.map(celda => celda.trim())
      continue
    }

    onFila(filaAObjeto(encabezados, celdas))
    filas++
  }

  return filas
}
