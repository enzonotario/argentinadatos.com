import { spawnSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  crearDirectorioTemporal,
  descargarAArchivo,
  fechaHttpAIso,
} from '@/shared/extraction/descargarArchivo.js'

export const URL_GEOREF_DEPARTAMENTOS =
  'https://infra.datos.gob.ar/georef/departamentos.geojson'
export const URL_GEOREF_PROVINCIAS =
  'https://infra.datos.gob.ar/georef/provincias.geojson'
export const URL_POBLACION_2022 =
  'https://www.indec.gob.ar/ftp/cuadros/poblacion/base_estimaciones_pob_deptos_2022_2035.csv'
export const URL_POBLACION_2010 =
  'https://www.indec.gob.ar/ftp/cuadros/poblacion/proyeccion_departamentos_10_25.pdf'

function extraerTextoPdfLayout(rutaPdf) {
  const rutaTxt = `${rutaPdf}.txt`
  const resultado = spawnSync('pdftotext', ['-layout', rutaPdf, rutaTxt], {
    encoding: 'utf8',
  })

  if (resultado.status !== 0) {
    throw new Error(
      'pdftotext is required to parse the INDEC 2010-2025 population PDF',
    )
  }

  return rutaTxt
}

export async function extraerFuentesGeo() {
  const dir = await crearDirectorioTemporal('argentinadatos-geo-')

  const departamentosPath = join(dir, 'departamentos.geojson')
  const provinciasPath = join(dir, 'provincias.geojson')
  const poblacionCsvPath = join(dir, 'poblacion-2022.csv')
  const poblacionPdfPath = join(dir, 'poblacion-2010.pdf')

  const [departamentos, provincias, csv, pdf] = await Promise.all([
    descargarAArchivo(URL_GEOREF_DEPARTAMENTOS, departamentosPath),
    descargarAArchivo(URL_GEOREF_PROVINCIAS, provinciasPath),
    descargarAArchivo(URL_POBLACION_2022, poblacionCsvPath),
    descargarAArchivo(URL_POBLACION_2010, poblacionPdfPath),
  ])

  const textoPdf = await readFile(
    extraerTextoPdfLayout(poblacionPdfPath),
    'utf8',
  )

  return {
    departamentos: JSON.parse(await readFile(departamentosPath, 'utf8')),
    provincias: JSON.parse(await readFile(provinciasPath, 'utf8')),
    poblacionCsvPath,
    textoPdf,
    actualizadoGeo:
      fechaHttpAIso(departamentos.lastModified) ||
      fechaHttpAIso(provincias.lastModified),
    actualizadoPoblacionCsv: fechaHttpAIso(csv.lastModified),
    actualizadoPoblacionPdf: fechaHttpAIso(pdf.lastModified),
  }
}
