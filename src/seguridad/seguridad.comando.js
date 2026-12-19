import { escribirRuta, existeRuta, leerRuta } from '@/utils/rutas.js'
import {
  descargarSnicDepartamentos,
  metadatosSnicDepartamentos,
  recorrerCsvSnic,
} from '@/seguridad/extraccion/extraerSnic.js'
import {
  aniosDisponibles,
  catalogoPublico,
  crearAcumuladorDelitos,
  crearSeriesDelitos,
  incorporarAnioEnSeries,
  incorporarFilaSnic,
  materializarAnio,
  materializarProvincias,
  serializarSerieUnidad,
} from '@/seguridad/normalizacion/agregarDelitos.js'
import { mapaPoblacion } from '@/geo/normalizacion/parsearPoblacion.js'

function idsDesdeGeojson(coleccion) {
  return new Set(
    (coleccion?.features || []).map(feature => feature.properties.id),
  )
}

function poblacionDesdeArchivo() {
  const publicado = leerRuta('/geo/poblacion/departamentos')
  if (!publicado?.poblacion) return new Map()
  return mapaPoblacion(publicado.poblacion)
}

function sinCambios(actualizadoRemoto) {
  if (!actualizadoRemoto) return false
  if (!existeRuta('/seguridad/delitos/departamentos')) return false
  if (!existeRuta('/seguridad/delitos/series/provincias/02')) return false
  const indice = leerRuta('/seguridad/delitos/departamentos')
  return Boolean(
    indice?.actualizado && indice.actualizado === actualizadoRemoto,
  )
}

export default async function seguridadComando({ forzar = false } = {}) {
  const geo = leerRuta('/geo/departamentos')
  if (!geo?.features?.length) {
    throw new Error('Department geometry is required before SNIC extraction')
  }

  const meta = await metadatosSnicDepartamentos()
  if (!forzar && sinCambios(meta.actualizado)) {
    console.log('SNIC departmental file unchanged, skip')
    return { omitido: true, actualizado: meta.actualizado }
  }

  const descarga = await descargarSnicDepartamentos()
  const actualizado = descarga.actualizado || meta.actualizado
  const idsGeograficos = idsDesdeGeojson(geo)
  const poblacionPorId = poblacionDesdeArchivo()
  const acumulador = crearAcumuladorDelitos()

  const filas = await recorrerCsvSnic(descarga.destino, fila => {
    incorporarFilaSnic(acumulador, fila, idsGeograficos)
  })

  const anios = aniosDisponibles(acumulador)
  if (!anios.length) {
    throw new Error('SNIC extraction produced no years')
  }

  escribirRuta('/seguridad/delitos/tipos', catalogoPublico(acumulador), true)
  escribirRuta(
    '/seguridad/delitos/departamentos',
    {
      fuente: 'SNIC - Ministerio de Seguridad',
      licencia: 'CC-BY-4.0',
      actualizado,
      anios,
      ultimoAnio: anios[anios.length - 1],
    },
    true,
  )
  escribirRuta(
    '/seguridad/delitos/provincias',
    {
      fuente: 'SNIC - Ministerio de Seguridad',
      licencia: 'CC-BY-4.0',
      actualizado,
      anios,
      ultimoAnio: anios[anios.length - 1],
    },
    true,
  )

  const totales = {}
  const series = crearSeriesDelitos()
  const metaSerie = {
    fuente: 'SNIC - Ministerio de Seguridad',
    licencia: 'CC-BY-4.0',
    actualizado,
  }

  for (const anio of anios) {
    const departamentos = materializarAnio(acumulador, anio, {
      actualizado,
      poblacionPorId,
    })
    const provincias = materializarProvincias(departamentos, poblacionPorId)
    const { sinDeterminar: _sinDeterminar, ...departamentosPublicos } =
      departamentos
    escribirRuta(
      `/seguridad/delitos/departamentos/${anio}`,
      departamentosPublicos,
      true,
    )
    escribirRuta(`/seguridad/delitos/provincias/${anio}`, provincias, true)
    incorporarAnioEnSeries(series, departamentos, provincias)
    totales[anio] = departamentos.totales.hechos
  }

  for (const [id, serie] of series.departamentos) {
    escribirRuta(
      `/seguridad/delitos/series/departamentos/${id}`,
      serializarSerieUnidad(id, serie, metaSerie),
      true,
    )
  }
  for (const [id, serie] of series.provincias) {
    escribirRuta(
      `/seguridad/delitos/series/provincias/${id}`,
      serializarSerieUnidad(id, serie, metaSerie),
      true,
    )
  }

  return {
    omitido: false,
    filas,
    anios,
    actualizado,
    totales,
    series: {
      departamentos: series.departamentos.size,
      provincias: series.provincias.size,
    },
  }
}
