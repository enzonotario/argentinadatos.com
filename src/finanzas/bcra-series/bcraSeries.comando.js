import {
  SERIES,
  DIAS_RECIENTES,
  MESES_RECIENTES,
  CONCURRENCIA,
} from '@/finanzas/bcra-series/catalogo.js'
import {
  extraerSerieBcra,
  mapConConcurrencia,
} from '@/finanzas/bcra-series/extraccion/extraerBcraSeries.js'
import {
  fusionarSeriePorFecha,
  rangoConsulta,
} from '@/finanzas/bcra-series/normalizacion/fusionarSerie.js'
import {
  guardarCatalogoBcra,
  guardarSerieBcra,
  rutaSerie,
} from '@/finanzas/bcra-series/guardado/guardarBcraSeries.js'
import { existeRuta, leerRuta } from '@/utils/rutas.js'

export default async function bcraSeriesComando({
  ahora = new Date(),
  forzarFull = false,
  series = SERIES,
  concurrencia = CONCURRENCIA,
} = {}) {
  console.log(
    `BCRA series: ${series.length} serie(s), concurrencia=${concurrencia}`,
  )

  const catalogo = await mapConConcurrencia(
    series,
    concurrencia,
    async serie => {
      const ruta = rutaSerie(serie.slug)
      const tieneHistorial = !forzarFull && existeRuta(ruta)
      const existentes = tieneHistorial ? leerRuta(ruta) || [] : []
      const { desde, hasta, modo } = rangoConsulta(serie, {
        tieneHistorial,
        ahora,
        diasRecientes: DIAS_RECIENTES,
        mesesRecientes: MESES_RECIENTES,
      })

      console.log(
        `  ${serie.slug} (id=${serie.id}) ${modo}: ${desde} .. ${hasta}`,
      )

      const descargados = await extraerSerieBcra(serie.id, desde, hasta)
      const fusionados = fusionarSeriePorFecha(existentes, descargados)

      guardarSerieBcra(serie.slug, fusionados)

      const primero = fusionados[0] || null
      const ultimo = fusionados[fusionados.length - 1] || null

      console.log(
        `  ${serie.slug}: ${fusionados.length} puntos (${descargados.length} nuevos/revisados)`,
      )

      return {
        slug: serie.slug,
        id: serie.id,
        descripcion: serie.descripcion,
        categoria: serie.categoria,
        grupo: serie.grupo,
        unidad: serie.unidad,
        moneda: serie.moneda,
        periodicidad: serie.periodicidad,
        desde: primero?.fecha || serie.desde,
        hasta: ultimo?.fecha || null,
        ultimoValor: ultimo?.valor ?? null,
      }
    },
  )

  catalogo.sort((a, b) => a.slug.localeCompare(b.slug))
  guardarCatalogoBcra(catalogo)

  console.log(`BCRA series: catálogo con ${catalogo.length} entradas`)
  return { catalogo }
}
