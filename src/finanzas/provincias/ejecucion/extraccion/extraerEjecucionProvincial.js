import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { logGrupo, logError, logMensaje } from '@/log.js'
import {
  parsearLibroSerieAnualApnf,
  parsearLibroTrimestralApnf,
} from '@/finanzas/provincias/ejecucion/parseo/parsearEjecucionApnf.js'
import {
  URL_EJECUCIONES_APNF,
  descubrirPublicacionesApnf,
  elegirPublicacionesParaEjecucion,
} from '@/finanzas/provincias/ejecucion/extraccion/descubrirPublicacionesApnf.js'
import {
  URL_POBLACION_CSV_2022,
  URL_POBLACION_PROVINCIAS_2010,
  combinarPoblacionProvincial,
  parsearPoblacionCsvDepartamental,
  parsearPoblacionProvincialXls,
  poblacionProvincialDesdeGeoPublicado,
} from '@/finanzas/provincias/ejecucion/poblacion/poblacionProvincial.js'

const log = logGrupo({
  fuente: 'extraerEjecucionProvincial',
  tipo: 'extraccion',
})

const USER_AGENT =
  'Mozilla/5.0 (compatible; ArgentinaDatos/1.0; +https://argentinadatos.com)'

async function fetchConReintento(url, opciones = {}, intentos = 3) {
  let ultimoError = null

  for (let intento = 0; intento < intentos; intento++) {
    try {
      const respuesta = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
        redirect: 'follow',
        ...opciones,
      })

      if (!respuesta.ok) {
        throw new Error(`Download failed ${respuesta.status} for ${url}`)
      }

      return respuesta
    } catch (error) {
      ultimoError = error
      await new Promise(resolve => setTimeout(resolve, 700))
    }
  }

  throw ultimoError
}

async function descargarBuffer(url) {
  const respuesta = await fetchConReintento(url)
  const buffer = Buffer.from(await respuesta.arrayBuffer())
  return {
    buffer,
    lastModified: respuesta.headers.get('last-modified'),
  }
}

async function descargarTexto(url) {
  const respuesta = await fetchConReintento(url)
  return respuesta.text()
}

function fechaHttpAIso(valor) {
  if (!valor) return null
  const fecha = new Date(valor)
  if (Number.isNaN(fecha.getTime())) return null
  return fecha.toISOString().slice(0, 10)
}

async function extraerPoblacionProvincial() {
  const geo = poblacionProvincialDesdeGeoPublicado()
  if (geo.size) {
    logMensaje(log, 'Using published geo departmental population totals')
    return geo
  }

  const dir = await mkdtemp(join(tmpdir(), 'argentinadatos-poblacion-'))
  const csvPath = join(dir, 'poblacion-2022.csv')

  const [csv, provincias] = await Promise.all([
    descargarBuffer(URL_POBLACION_CSV_2022),
    descargarBuffer(URL_POBLACION_PROVINCIAS_2010),
  ])

  await writeFile(csvPath, csv.buffer)

  const csv2022 = await parsearPoblacionCsvDepartamental(csvPath)
  const provincias2010 = parsearPoblacionProvincialXls(provincias.buffer)

  return combinarPoblacionProvincial({ csv2022, provincias2010 })
}

export async function extraerEjecucionProvincial() {
  try {
    const html = await descargarTexto(URL_EJECUCIONES_APNF)
    const descubiertas = descubrirPublicacionesApnf(html)
    const elegidas = elegirPublicacionesParaEjecucion(descubiertas)

    if (!elegidas.serieAnual && !elegidas.trimestrales.length) {
      throw new Error('No APNF execution workbooks found on the source page')
    }

    const porAnio = {}
    let actualizado = null

    if (elegidas.serieAnual) {
      logMensaje(log, 'Downloading APNF annual series', elegidas.serieAnual)
      const descarga = await descargarBuffer(elegidas.serieAnual.url)
      const serie = parsearLibroSerieAnualApnf(descarga.buffer)
      Object.assign(porAnio, serie.porAnio)
      actualizado = fechaHttpAIso(descarga.lastModified) || actualizado
    }

    for (const publicacion of elegidas.trimestrales) {
      logMensaje(log, 'Downloading APNF quarterly workbook', publicacion)
      const descarga = await descargarBuffer(publicacion.url)
      const parsed = parsearLibroTrimestralApnf(descarga.buffer, publicacion)
      porAnio[publicacion.anio] = {
        anio: publicacion.anio,
        trimestre: parsed.trimestre || publicacion.trimestre,
        provincias: parsed.provincias,
      }
      actualizado = fechaHttpAIso(descarga.lastModified) || actualizado
    }

    const poblacion = await extraerPoblacionProvincial()
    const anios = Object.keys(porAnio)
      .map(anio => Number.parseInt(anio, 10))
      .sort((a, b) => a - b)

    if (!anios.length) {
      throw new Error('Provincial execution extraction produced no years')
    }

    return {
      fuente: 'Secretaría de Hacienda',
      actualizado: actualizado || new Date().toISOString().slice(0, 10),
      anios,
      porAnio,
      poblacion,
    }
  } catch (error) {
    logError(log, error)
    throw error
  }
}
