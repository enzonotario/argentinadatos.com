import { mkdir, mkdtemp, stat, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { logGrupo, logError, logMensaje } from '@/log.js'
import { extraerCsvDeZip } from '@/finanzas/compartido/extraccion/zip.js'
import {
  descargarConCache,
  existeRecurso,
  fetchConReintento,
} from '@/finanzas/presupuesto/extraccion/descargas.js'
import {
  parsearSerieFinfunArchivo,
  parsearSeriePibArchivo,
} from '@/finanzas/presupuesto/parseo/parsearSeries.js'
import { parsearTotalesArchivo } from '@/finanzas/presupuesto/parseo/parsearTotales.js'
import { parsearCreditoAnualArchivo } from '@/finanzas/presupuesto/parseo/parsearCreditoAnual.js'
import {
  URL_POBLACION_CSV_2022,
  URL_POBLACION_PROVINCIAS_2010,
  combinarPoblacionProvincial,
  parsearPoblacionCsvDepartamental,
  parsearPoblacionProvincialXls,
  poblacionProvincialDesdeGeoPublicado,
} from '@/finanzas/provincias/ejecucion/poblacion/poblacionProvincial.js'
import { FUENTE_DGSIAF } from '@/finanzas/presupuesto/catalogo.js'

const log = logGrupo({
  fuente: 'extraerPresupuestoNacional',
  tipo: 'extraccion',
})

export const URL_BASE_DGSIAF =
  'https://dgsiaf-repo.mecon.gob.ar/repository/pa/datasets'
export const URL_SERIE_FINFUN = `${URL_BASE_DGSIAF}/serie_finfun_anual.csv`
export const URL_SERIE_PIB = `${URL_BASE_DGSIAF}/serie_pib_anual.csv`
export const URL_TOTALES = `${URL_BASE_DGSIAF}/totales-de-presupuesto.zip`

export function urlCreditoAnual(anio) {
  return `${URL_BASE_DGSIAF}/${anio}/credito-anual-${anio}.zip`
}

export function directorioCachePresupuesto() {
  return join(process.cwd(), 'tmp', 'presupuesto-nacional')
}

async function extraerPoblacionProvincial() {
  const geo = poblacionProvincialDesdeGeoPublicado()
  if (geo.size) {
    logMensaje(log, 'Using published geo departmental population totals')
    return geo
  }

  const dir = await mkdtemp(join(tmpdir(), 'argentinadatos-poblacion-'))
  const csvPath = join(dir, 'poblacion-2022.csv')
  const [csvResp, xlsResp] = await Promise.all([
    fetchConReintento(URL_POBLACION_CSV_2022),
    fetchConReintento(URL_POBLACION_PROVINCIAS_2010),
  ])

  if (!csvResp.ok || !xlsResp.ok) {
    throw new Error('Failed to download INDEC provincial population sources')
  }

  await writeFile(csvPath, Buffer.from(await csvResp.arrayBuffer()))
  const csv2022 = await parsearPoblacionCsvDepartamental(csvPath)
  const provincias2010 = parsearPoblacionProvincialXls(
    Buffer.from(await xlsResp.arrayBuffer()),
  )

  return combinarPoblacionProvincial({ csv2022, provincias2010 })
}

async function descubrirAniosCreditoAnual(desde, hasta) {
  const anios = []
  for (let anio = desde; anio <= hasta; anio++) {
    const url = urlCreditoAnual(anio)
    const cacheZip = join(
      directorioCachePresupuesto(),
      `credito-anual-${anio}.zip`,
    )
    try {
      const probe = await existeRecurso(url)
      if (probe.ok) {
        anios.push(anio)
        continue
      }
    } catch (error) {
      try {
        const info = await stat(cacheZip)
        if (info.size) {
          logMensaje(
            log,
            'Using cached annual credit ZIP after probe failure',
            {
              anio,
              error: error.message,
            },
          )
          anios.push(anio)
          continue
        }
      } catch {
        // No usable cache for this year.
      }
      throw error
    }
    if (anio >= 2004 && anio < hasta) {
      throw new Error(`Annual credit ZIP missing for closed year ${anio}`)
    }
    logMensaje(log, 'Annual credit ZIP not published', { anio })
  }
  return anios
}

export async function extraerPresupuestoNacional() {
  try {
    const cache = directorioCachePresupuesto()
    await mkdir(cache, { recursive: true })

    const finfunPath = join(cache, 'serie_finfun_anual.csv')
    const pibPath = join(cache, 'serie_pib_anual.csv')
    const totalesZip = join(cache, 'totales-de-presupuesto.zip')
    const totalesCsv = join(cache, 'totales-de-presupuesto.csv')

    logMensaje(log, 'Downloading national budget series')
    const [finfunDl, pibDl, totalesDl] = await Promise.all([
      descargarConCache(URL_SERIE_FINFUN, finfunPath),
      descargarConCache(URL_SERIE_PIB, pibPath),
      descargarConCache(URL_TOTALES, totalesZip),
    ])

    await extraerCsvDeZip(totalesZip, totalesCsv)

    const finfun = await parsearSerieFinfunArchivo(finfunPath)
    const pib = await parsearSeriePibArchivo(pibPath)
    const totales = await parsearTotalesArchivo(totalesCsv)

    const anioActual = new Date().getFullYear()
    const aniosCredito = await descubrirAniosCreditoAnual(2004, anioActual)
    const creditoPorAnio = {}
    let actualizadoCredito = null

    for (const anio of aniosCredito) {
      const zipPath = join(cache, `credito-anual-${anio}.zip`)
      const csvPath = join(cache, `credito-anual-${anio}.csv`)
      logMensaje(log, 'Downloading annual credit execution', { anio })
      const descarga = await descargarConCache(urlCreditoAnual(anio), zipPath)
      await extraerCsvDeZip(zipPath, csvPath)
      creditoPorAnio[anio] = await parsearCreditoAnualArchivo(csvPath, anio)
      actualizadoCredito = descarga.actualizado || actualizadoCredito
      await unlink(csvPath).catch(() => {})
    }

    const poblacion = await extraerPoblacionProvincial()
    const actualizado =
      [
        totales.actualizado,
        actualizadoCredito,
        finfunDl.actualizado,
        pibDl.actualizado,
        totalesDl.actualizado,
      ]
        .filter(Boolean)
        .sort()
        .at(-1) || new Date().toISOString().slice(0, 10)

    return {
      fuente: FUENTE_DGSIAF,
      actualizado,
      finfun,
      pib,
      totales,
      creditoPorAnio,
      aniosCredito,
      poblacion,
      anioActual,
    }
  } catch (error) {
    logError(log, error)
    throw error
  }
}
