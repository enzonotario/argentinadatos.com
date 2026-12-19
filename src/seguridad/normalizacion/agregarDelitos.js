import {
  aliasDepartamentoSnic,
  esCodigoNoGeografico,
  provinciaIdDesdeDepartamento,
} from '@/seguridad/normalizacion/aliasDepartamentos.js'
import { codigosHoja } from '@/seguridad/normalizacion/codigosHoja.js'
import { parsearEntero } from '@/seguridad/parseo/parsearCsv.js'

function bucketVacio() {
  return { hechos: 0, victimas: 0 }
}

function sumar(destino, hechos, victimas) {
  destino.hechos += hechos
  destino.victimas += victimas
}

function tasaPorCienMil(hechos, poblacion) {
  if (!poblacion) return null
  return Math.round((hechos / poblacion) * 100000 * 100) / 100
}

function asegurarDepto(mapa, id) {
  if (!mapa.has(id)) {
    mapa.set(id, { tipos: new Map() })
  }
  return mapa.get(id)
}

function asegurarTipo(mapa, tipoId) {
  if (!mapa.has(tipoId)) {
    mapa.set(tipoId, bucketVacio())
  }
  return mapa.get(tipoId)
}

export function crearAcumuladorDelitos() {
  return {
    catalogo: new Map(),
    porAnio: new Map(),
  }
}

function asegurarAnio(acumulador, anio) {
  if (!acumulador.porAnio.has(anio)) {
    acumulador.porAnio.set(anio, {
      departamentos: new Map(),
      residual: new Map(),
      codigos: new Set(),
    })
  }
  return acumulador.porAnio.get(anio)
}

export function incorporarFilaSnic(acumulador, fila, idsGeograficos) {
  const anio = Number.parseInt(fila.anio, 10)
  const tipoId = String(fila.codigo_delito_snic_id || '').trim()
  const tipoNombre = String(fila.codigo_delito_snic_nombre || '').trim()
  if (!Number.isFinite(anio) || !tipoId) return

  if (tipoNombre) {
    acumulador.catalogo.set(tipoId, tipoNombre)
  }

  const hechos = parsearEntero(fila.cantidad_hechos)
  const victimas = parsearEntero(fila.cantidad_victimas)
  const anioBucket = asegurarAnio(acumulador, anio)
  anioBucket.codigos.add(tipoId)

  const alias = aliasDepartamentoSnic(fila.departamento_id)
  const geografico =
    alias &&
    !esCodigoNoGeografico(alias) &&
    (!idsGeograficos || idsGeograficos.has(alias))

  if (!geografico) {
    sumar(asegurarTipo(anioBucket.residual, tipoId), hechos, victimas)
    return
  }

  const depto = asegurarDepto(anioBucket.departamentos, alias)
  sumar(asegurarTipo(depto.tipos, tipoId), hechos, victimas)
}

function serializarTipos(tipos, hojas, poblacion, soloHojasEnTotal) {
  const salida = {}
  const total = bucketVacio()

  const ids = [...tipos.keys()].sort((a, b) =>
    a.localeCompare(b, 'es', { numeric: true }),
  )

  for (const tipoId of ids) {
    const valores = tipos.get(tipoId)
    salida[tipoId] = {
      hechos: valores.hechos,
      victimas: valores.victimas,
      tasa: tasaPorCienMil(valores.hechos, poblacion),
    }

    if (!soloHojasEnTotal || hojas.has(tipoId)) {
      sumar(total, valores.hechos, valores.victimas)
    }
  }

  return {
    tipos: salida,
    total: {
      hechos: total.hechos,
      victimas: total.victimas,
      tasa: tasaPorCienMil(total.hechos, poblacion),
    },
  }
}

export function materializarAnio(acumulador, anio, opciones = {}) {
  const bucket = acumulador.porAnio.get(anio)
  if (!bucket) return null

  const hojas = codigosHoja(bucket.codigos)
  const poblacionPorId = opciones.poblacionPorId || new Map()
  const departamentos = []
  let hechosMapeados = 0
  let victimasMapeadas = 0
  const residual = bucketVacio()
  for (const [tipoId, valores] of bucket.residual.entries()) {
    if (hojas.has(tipoId)) {
      sumar(residual, valores.hechos, valores.victimas)
    }
  }

  const ids = [...bucket.departamentos.keys()].sort()
  for (const id of ids) {
    const poblacion = poblacionPorId.get(`${id}|${anio}`) ?? null
    const serializado = serializarTipos(
      bucket.departamentos.get(id).tipos,
      hojas,
      poblacion,
      true,
    )
    hechosMapeados += serializado.total.hechos
    victimasMapeadas += serializado.total.victimas
    departamentos.push({
      id,
      total: serializado.total,
      tipos: serializado.tipos,
    })
  }

  return {
    anio,
    fuente: 'SNIC - Ministerio de Seguridad',
    licencia: 'CC-BY-4.0',
    actualizado: opciones.actualizado || null,
    poblacionAnio: anio,
    tasaBase: 100000,
    residual: {
      hechos: residual.hechos,
      victimas: residual.victimas,
      nota: 'Incluye departamentos sin determinar, códigos no geográficos y unidades no comparables.',
    },
    totales: {
      hechos: hechosMapeados + residual.hechos,
      victimas: victimasMapeadas + residual.victimas,
      criterio: 'solo códigos hoja',
    },
    departamentos,
  }
}

export function materializarProvincias(anioMaterializado, poblacionPorId) {
  const porProvincia = new Map()

  for (const depto of anioMaterializado.departamentos) {
    const provinciaId = provinciaIdDesdeDepartamento(depto.id)
    if (!porProvincia.has(provinciaId)) {
      porProvincia.set(provinciaId, {
        hechos: 0,
        victimas: 0,
        tipos: new Map(),
        poblacion: 0,
        tienePoblacion: false,
      })
    }

    const bucket = porProvincia.get(provinciaId)
    bucket.hechos += depto.total.hechos
    bucket.victimas += depto.total.victimas

    const poblacion = poblacionPorId.get(
      `${depto.id}|${anioMaterializado.anio}`,
    )
    if (poblacion) {
      bucket.poblacion += poblacion
      bucket.tienePoblacion = true
    }

    for (const [tipoId, valores] of Object.entries(depto.tipos)) {
      if (!bucket.tipos.has(tipoId)) {
        bucket.tipos.set(tipoId, bucketVacio())
      }
      sumar(bucket.tipos.get(tipoId), valores.hechos, valores.victimas)
    }
  }

  const provincias = [...porProvincia.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, bucket]) => {
      const poblacion = bucket.tienePoblacion ? bucket.poblacion : null
      const tipos = {}
      for (const tipoId of [...bucket.tipos.keys()].sort((a, b) =>
        a.localeCompare(b, 'es', { numeric: true }),
      )) {
        const valores = bucket.tipos.get(tipoId)
        tipos[tipoId] = {
          hechos: valores.hechos,
          victimas: valores.victimas,
          tasa: tasaPorCienMil(valores.hechos, poblacion),
        }
      }

      return {
        id,
        total: {
          hechos: bucket.hechos,
          victimas: bucket.victimas,
          tasa: tasaPorCienMil(bucket.hechos, poblacion),
        },
        tipos,
      }
    })

  return {
    anio: anioMaterializado.anio,
    fuente: anioMaterializado.fuente,
    licencia: anioMaterializado.licencia,
    actualizado: anioMaterializado.actualizado,
    tasaBase: 100000,
    residual: anioMaterializado.residual,
    totales: anioMaterializado.totales,
    provincias,
  }
}

export function crearSeriesDelitos() {
  return {
    departamentos: new Map(),
    provincias: new Map(),
  }
}

function asegurarSerie(mapa, id) {
  if (!mapa.has(id)) {
    mapa.set(id, [])
  }
  return mapa.get(id)
}

function puntoSerie(anioPayload, unidad) {
  const punto = {
    anio: anioPayload.anio,
    total: unidad.total,
    tipos: unidad.tipos,
  }
  if (anioPayload.poblacionAnio != null) {
    punto.poblacionAnio = anioPayload.poblacionAnio
  }
  return punto
}

export function incorporarAnioEnSeries(
  series,
  departamentosAnio,
  provinciasAnio,
) {
  for (const departamento of departamentosAnio.departamentos) {
    asegurarSerie(series.departamentos, departamento.id).push(
      puntoSerie(departamentosAnio, departamento),
    )
  }

  for (const provincia of provinciasAnio.provincias) {
    asegurarSerie(series.provincias, provincia.id).push(
      puntoSerie(provinciasAnio, provincia),
    )
  }
}

export function serializarSerieUnidad(id, serie, meta) {
  return {
    id,
    fuente: meta.fuente,
    licencia: meta.licencia,
    actualizado: meta.actualizado,
    tasaBase: 100000,
    serie: [...serie].sort((a, b) => a.anio - b.anio),
  }
}

export function catalogoPublico(acumulador) {
  return [...acumulador.catalogo.entries()]
    .sort(([a], [b]) => a.localeCompare(b, 'es', { numeric: true }))
    .map(([id, nombre]) => ({ id, nombre }))
}

export function aniosDisponibles(acumulador) {
  return [...acumulador.porAnio.keys()].sort((a, b) => a - b)
}
