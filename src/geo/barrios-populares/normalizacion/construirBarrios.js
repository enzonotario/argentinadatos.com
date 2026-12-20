import {
  ACTUALIZADO_DATASET,
  FUENTE_BARRIOS,
} from '@/geo/barrios-populares/catalogo.js'
import {
  centroideGeometria,
  departamentoPorPunto,
} from '@/geo/barrios-populares/normalizacion/geometria.js'
import {
  indexarGeojsonBarrios,
  parsearCsvBarrios,
} from '@/geo/barrios-populares/parseo/parsearBarrios.js'
import { indexarDepartamentosGeo } from '@/censo/2022/educacion/normalizacion/construirEducacion.js'
import {
  ALIAS_DEPARTAMENTO,
  normalizarNombre,
  resolverProvinciaId,
} from '@/geo/normalizacion/nombres.js'

const ALIAS_DEPARTAMENTO_RENABAP = {
  ...ALIAS_DEPARTAMENTO,
  '06|jose m ezeiza': 'ezeiza',
}

function provinciaIdDesdeNombre(nombre) {
  const clave = normalizarNombre(nombre)
  if (clave === 'tierra del fuego' || clave.startsWith('tierra del fuego')) {
    return '94'
  }
  return resolverProvinciaId(nombre)
}

function resolverPorNombre(indice, provinciaId, nombreDepartamento) {
  const claveNombre = normalizarNombre(nombreDepartamento)
  const alias =
    ALIAS_DEPARTAMENTO_RENABAP[`${provinciaId}|${claveNombre}`] || claveNombre
  return indice.porClave.get(`${provinciaId}|${alias}`) || null
}

export function construirBarriosPublicos({
  csv,
  geojson,
  departamentosGeo,
  departamentosGeojson,
  actualizado = ACTUALIZADO_DATASET,
}) {
  const filas = parsearCsvBarrios(csv)
  const geometrias = indexarGeojsonBarrios(geojson)
  const indice = indexarDepartamentosGeo(departamentosGeo)
  const provinciasPorId = new Map()

  for (const departamento of departamentosGeo) {
    const provinciaId = String(departamento.provinciaId).padStart(2, '0')
    if (!provinciasPorId.has(provinciaId)) {
      provinciasPorId.set(provinciaId, {
        id: provinciaId,
        nombre: departamento.provinciaNombre,
      })
    }
  }

  const puntos = []
  const porProvincia = new Map()
  const porDepartamento = new Map()
  let unmatched = 0
  let familiasPais = 0

  for (const fila of filas) {
    if (!fila.id) throw new Error('RENABAP row is missing id_renabap')
    const familias = Number.isFinite(fila.familias) ? fila.familias : 0
    const feature = geometrias.get(fila.id)
    const centro = centroideGeometria(feature?.geometry)
    if (!centro) {
      unmatched += 1
      continue
    }

    const provinciaId = provinciaIdDesdeNombre(fila.provincia)
    let geo = provinciaId
      ? resolverPorNombre(indice, provinciaId, fila.departamento)
      : null

    if (!geo) {
      const porPunto = departamentoPorPunto(
        centro.lon,
        centro.lat,
        departamentosGeojson,
      )
      if (porPunto?.id) {
        geo = indice.porId.get(String(porPunto.id).padStart(5, '0'))
      }
    }

    if (!geo) {
      unmatched += 1
      continue
    }

    const provincia = provinciasPorId.get(geo.provinciaId)
    puntos.push({
      id: fila.id,
      nombre: fila.nombre,
      lat: centro.lat,
      lon: centro.lon,
      familias,
      departamentoId: geo.id,
      provinciaId: geo.provinciaId,
    })

    familiasPais += familias

    if (!porProvincia.has(geo.provinciaId)) {
      porProvincia.set(geo.provinciaId, {
        id: geo.provinciaId,
        nombre: provincia?.nombre || geo.provinciaNombre,
        barrios: 0,
        familias: 0,
      })
    }
    const provinciaAcc = porProvincia.get(geo.provinciaId)
    provinciaAcc.barrios += 1
    provinciaAcc.familias += familias

    if (!porDepartamento.has(geo.id)) {
      porDepartamento.set(geo.id, {
        id: geo.id,
        nombre: geo.nombre,
        provincia: {
          id: geo.provinciaId,
          nombre: provincia?.nombre || geo.provinciaNombre,
        },
        barrios: 0,
        familias: 0,
      })
    }
    const deptoAcc = porDepartamento.get(geo.id)
    deptoAcc.barrios += 1
    deptoAcc.familias += familias
  }

  puntos.sort((a, b) => Number(a.id) - Number(b.id) || a.id.localeCompare(b.id))
  const provincias = [...porProvincia.values()].sort((a, b) =>
    a.id.localeCompare(b.id),
  )
  const departamentos = [...porDepartamento.values()].sort((a, b) =>
    a.id.localeCompare(b.id),
  )

  const resumen = {
    fuente: FUENTE_BARRIOS,
    actualizado,
    pais: {
      barrios: puntos.length,
      familias: familiasPais,
    },
    provincias,
    departamentos,
  }

  const puntosPublicos = {
    fuente: FUENTE_BARRIOS,
    actualizado,
    barrios: puntos,
  }

  return {
    resumen,
    puntos: puntosPublicos,
    unmatched,
    totalFuente: filas.length,
  }
}
