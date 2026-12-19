import { extraerFuentesGeo } from '@/geo/extraccion/extraerGeo.js'
import {
  indiceDesdeDepartamentos,
  normalizarProvincias,
  simplificarDepartamentosHastaLimite,
} from '@/geo/normalizacion/normalizarGeojson.js'
import {
  indexarDepartamentosPorNombre,
  mapaPoblacion,
  ordenarPoblacion,
  parsearPoblacionCsv2022,
  parsearPoblacionPdfLayout,
} from '@/geo/normalizacion/parsearPoblacion.js'
import { guardarGeojson, guardarJson } from '@/geo/guardado/guardarGeo.js'

export function construirPoblacionPublica(filas) {
  const ordenadas = ordenarPoblacion(filas)
  const anios = [...new Set(ordenadas.map(fila => fila.anio))].sort(
    (a, b) => a - b,
  )

  return { ordenadas, anios }
}

export default async function geoComando() {
  const fuentes = await extraerFuentesGeo()
  const departamentos = simplificarDepartamentosHastaLimite(
    fuentes.departamentos,
  )
  const provincias = normalizarProvincias(fuentes.provincias, {
    decimales: 5,
    epsilon: 0,
  })
  const indice = indexarDepartamentosPorNombre(departamentos)

  const poblacionPdf = parsearPoblacionPdfLayout(fuentes.textoPdf, indice)
  const poblacionCsv = await parsearPoblacionCsv2022(fuentes.poblacionCsvPath)
  const { ordenadas, anios } = construirPoblacionPublica([
    ...poblacionPdf,
    ...poblacionCsv,
  ])

  if (departamentos.features.length < 500) {
    throw new Error('Unexpected department geometry count')
  }

  if (!poblacionPdf.length || !poblacionCsv.length) {
    throw new Error('Population extraction returned no rows')
  }

  guardarGeojson('/geo/departamentos', departamentos)
  guardarGeojson('/geo/provincias', provincias)
  guardarJson('/geo/departamentos/indice', {
    actualizado: fuentes.actualizadoGeo,
    fuente: 'Georef / IGN',
    licencia: 'CC-BY-4.0',
    departamentos: indiceDesdeDepartamentos(departamentos),
  })

  guardarJson('/geo/poblacion/departamentos', {
    unidad: 'habitantes',
    fuente: 'INDEC',
    licencia: 'CC-BY-4.0',
    series: [
      {
        desde: 2010,
        hasta: 2021,
        fuente: 'INDEC estimaciones departamentales 2010-2025, Censo 2010',
        actualizado: fuentes.actualizadoPoblacionPdf,
      },
      {
        desde: 2022,
        hasta: 2035,
        fuente: 'INDEC estimaciones departamentales 2022-2035, Censo 2022',
        actualizado: fuentes.actualizadoPoblacionCsv,
      },
    ],
    anios,
    poblacion: ordenadas,
  })

  for (const anio of anios) {
    guardarJson(
      `/geo/poblacion/departamentos/${anio}`,
      ordenadas.filter(fila => fila.anio === anio),
    )
  }

  return {
    departamentos: departamentos.features.length,
    provincias: provincias.features.length,
    poblacion: ordenadas.length,
    mapa: mapaPoblacion(ordenadas),
  }
}
