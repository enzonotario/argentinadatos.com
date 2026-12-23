import {
  FUENTES_GENERACION,
  ID_SADI,
  IDS_DEMANDA_PRINCIPAL,
  IDS_DISTRIBUIDORAS,
  IDS_REGIONES_GRANDES,
  INTERVALO_MINUTOS,
  MUESTRAS_DIA_COMPLETO,
} from '@/energia/cammesa/catalogo.js'
import {
  esMuestraCincoMinutos,
  fechaDeTimestamp,
  horaDeTimestamp,
} from '@/energia/cammesa/normalizacion/fechas.js'

const GRANDES = new Set(IDS_REGIONES_GRANDES)
const DISTRIBUIDORAS = new Set(IDS_DISTRIBUIDORAS)
const PRINCIPALES = new Set(IDS_DEMANDA_PRINCIPAL)

/**
 * @param {number} valor
 * @param {number} decimales
 */
export function redondear(valor, decimales) {
  if (!Number.isFinite(valor)) return null
  const factor = 10 ** decimales
  return Math.round(valor * factor) / factor
}

/**
 * @param {string} nombre
 * @returns {string}
 */
export function slugRegion(nombre) {
  return String(nombre || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * @param {number} id
 * @returns {'total'|'region'|'distribuidora'|'provincia'}
 */
export function tipoRegion(id) {
  if (id === ID_SADI) return 'total'
  if (GRANDES.has(id)) return 'region'
  if (DISTRIBUIDORAS.has(id)) return 'distribuidora'
  return 'provincia'
}

/**
 * Deduplicate CAMMESA region rows that share the same `id` (425 appears twice).
 * Prefer the large-region label when both exist.
 * @param {object[]} crudas
 */
export function deduplicarRegiones(crudas) {
  const porId = new Map()

  for (const cruda of crudas || []) {
    const id = Number(cruda.id)
    if (!Number.isFinite(id)) continue

    const nombre = String(cruda.nombre ?? '').trim()
    if (!nombre) continue

    const candidata = {
      id,
      nombre,
      slug: id === ID_SADI ? 'sadi' : slugRegion(nombre),
      tipo: tipoRegion(id),
      idPadre: cruda.idPadre == null ? null : Number(cruda.idPadre),
      idElemento: cruda.idElemento == null ? null : Number(cruda.idElemento),
    }

    const previa = porId.get(id)
    if (!previa) {
      porId.set(id, candidata)
      continue
    }

    const preferirNueva =
      GRANDES.has(id) && candidata.nombre.length >= previa.nombre.length
    if (preferirNueva) porId.set(id, candidata)
  }

  return [...porId.values()].sort((a, b) => a.id - b.id)
}

/**
 * @param {object[]} regiones
 * @returns {object[]}
 */
export function regionesDemandaPrincipal(regiones) {
  return regiones.filter(region => PRINCIPALES.has(region.id))
}

/**
 * @param {number} mw
 * @param {number} muestrasIntervalo
 */
export function energiaGwh(sumaMw, intervaloMinutos = INTERVALO_MINUTOS) {
  return (sumaMw * intervaloMinutos) / 60 / 1000
}

/**
 * Aggregate one region-day of CAMMESA demand/temperature points.
 * Samples whose ART date is not `fecha` (the closing midnight) are dropped.
 *
 * @param {object[]} puntos
 * @param {{ fecha: string, region: object }} contexto
 */
export function agregarDemandaDia(puntos, { fecha, region }) {
  const muestras = []

  for (const punto of puntos || []) {
    if (fechaDeTimestamp(punto.fecha) !== fecha) continue
    const dem = Number(punto.dem)
    if (!Number.isFinite(dem)) continue
    muestras.push({
      fecha: punto.fecha,
      dem,
      temp: Number.isFinite(Number(punto.temp)) ? Number(punto.temp) : null,
    })
  }

  if (!muestras.length) return null

  let demandaMaxima = muestras[0].dem
  let horaDemandaMaxima = horaDeTimestamp(muestras[0].fecha)
  let sumaDem = 0
  const temps = []

  for (const muestra of muestras) {
    sumaDem += muestra.dem
    if (muestra.dem > demandaMaxima) {
      demandaMaxima = muestra.dem
      horaDemandaMaxima = horaDeTimestamp(muestra.fecha)
    }
    if (muestra.temp != null) temps.push(muestra.temp)
  }

  const temperaturaMedia = temps.length
    ? temps.reduce((a, b) => a + b, 0) / temps.length
    : null

  return {
    fecha,
    region: region.id,
    regionNombre: region.nombre,
    demandaMaxima: redondear(demandaMaxima, 1),
    horaDemandaMaxima,
    demandaMedia: redondear(sumaDem / muestras.length, 1),
    energia: redondear(energiaGwh(sumaDem), 3),
    temperaturaMedia:
      temperaturaMedia == null ? null : redondear(temperaturaMedia, 1),
    temperaturaMaxima: temps.length ? redondear(Math.max(...temps), 1) : null,
    temperaturaMinima: temps.length ? redondear(Math.min(...temps), 1) : null,
    muestras: muestras.length,
  }
}

/**
 * @param {object} punto
 * @returns {number}
 */
export function puntajePuntoGeneracion(punto) {
  const presentes = FUENTES_GENERACION.filter(fuente =>
    Number.isFinite(Number(punto?.[fuente.origen])),
  ).length
  const completado = completarPuntoGeneracion(punto)
  return presentes * 10 + (completado ? 5 : 0)
}

/**
 * Treat missing source keys as 0 when the remaining sources are consistent.
 * Reconstruct total from sources when CAMMESA's sumTotal is an outlier.
 *
 * @param {object} punto
 */
export function completarPuntoGeneracion(punto) {
  if (!punto || !esMuestraCincoMinutos(punto.fecha)) return null

  const valores = {}
  let presentes = 0
  let suma = 0

  for (const fuente of FUENTES_GENERACION) {
    const crudo = punto[fuente.origen]
    if (Number.isFinite(Number(crudo))) {
      valores[fuente.destino] = Number(crudo)
      presentes += 1
    } else {
      valores[fuente.destino] = 0
    }
    suma += valores[fuente.destino]
  }

  if (presentes < 4) return null

  const sumTotal = Number(punto.sumTotal)
  const consistente =
    Number.isFinite(sumTotal) &&
    Math.abs(sumTotal - suma) <=
      Math.max(5, 0.02 * Math.max(Math.abs(sumTotal), Math.abs(suma), 1))

  const total = consistente ? sumTotal : presentes >= 4 ? suma : null
  if (!Number.isFinite(total)) return null

  return {
    fecha: punto.fecha,
    ...valores,
    total,
  }
}

/**
 * Union by timestamp. Prefer the sample with more source fields.
 * @param {object[]} existentes
 * @param {object[]} nuevos
 */
export function fusionarPuntosGeneracion(existentes, nuevos) {
  const porFecha = new Map()

  function considerar(punto) {
    if (!punto?.fecha) return
    const previa = porFecha.get(punto.fecha)
    if (
      !previa ||
      puntajePuntoGeneracion(punto) >= puntajePuntoGeneracion(previa)
    ) {
      porFecha.set(punto.fecha, punto)
    }
  }

  for (const punto of existentes || []) considerar(punto)
  for (const punto of nuevos || []) considerar(punto)

  return [...porFecha.values()].sort((a, b) =>
    String(a.fecha).localeCompare(String(b.fecha)),
  )
}

/**
 * @param {object[]} puntos
 * @param {{ fecha: string, region: object }} contexto
 */
export function agregarGeneracionDia(puntos, { fecha, region }) {
  const muestras = []

  for (const punto of puntos || []) {
    if (fechaDeTimestamp(punto.fecha) !== fecha) continue
    const completo = completarPuntoGeneracion(punto)
    if (completo) muestras.push(completo)
  }

  if (!muestras.length) return null

  const sumas = {
    hidraulica: 0,
    termica: 0,
    nuclear: 0,
    renovable: 0,
    importacion: 0,
    total: 0,
  }
  let potenciaMaxima = muestras[0].total

  for (const muestra of muestras) {
    sumas.hidraulica += muestra.hidraulica
    sumas.termica += muestra.termica
    sumas.nuclear += muestra.nuclear
    sumas.renovable += muestra.renovable
    sumas.importacion += muestra.importacion
    sumas.total += muestra.total
    if (muestra.total > potenciaMaxima) potenciaMaxima = muestra.total
  }

  const energia = {
    hidraulica: redondear(energiaGwh(sumas.hidraulica), 3),
    termica: redondear(energiaGwh(sumas.termica), 3),
    nuclear: redondear(energiaGwh(sumas.nuclear), 3),
    renovable: redondear(energiaGwh(sumas.renovable), 3),
    importacion: redondear(energiaGwh(sumas.importacion), 3),
    total: redondear(energiaGwh(sumas.total), 3),
  }

  const participacion = {}
  for (const clave of [
    'hidraulica',
    'termica',
    'nuclear',
    'renovable',
    'importacion',
  ]) {
    participacion[clave] =
      sumas.total > 0 ? redondear((sumas[clave] / sumas.total) * 100, 2) : null
  }

  return {
    fecha,
    region: region.id,
    regionNombre: region.nombre,
    ...energia,
    participacion,
    potenciaMaxima: redondear(potenciaMaxima, 1),
    muestras: muestras.length,
    completo: muestras.length >= MUESTRAS_DIA_COMPLETO,
  }
}

/**
 * Upsert rows keyed by fecha+region. Incoming rows replace the same key.
 * @param {object[]} existentes
 * @param {object[]} nuevos
 */
export function upsertFilas(existentes, nuevos) {
  const porClave = new Map()

  for (const fila of existentes || []) {
    if (!fila?.fecha || fila.region == null) continue
    porClave.set(`${fila.fecha}|${fila.region}`, fila)
  }
  for (const fila of nuevos || []) {
    if (!fila?.fecha || fila.region == null) continue
    porClave.set(`${fila.fecha}|${fila.region}`, fila)
  }

  return [...porClave.values()].sort((a, b) => {
    if (a.fecha !== b.fecha) return a.fecha.localeCompare(b.fecha)
    return Number(a.region) - Number(b.region)
  })
}

/**
 * Dates in the last `dias` window that are missing for any tracked region.
 * @param {object[]} serie
 * @param {number[]} ids
 * @param {string[]} fechas
 */
export function fechasFaltantes(serie, ids, fechas) {
  const presentes = new Set(
    (serie || []).map(fila => `${fila.fecha}|${fila.region}`),
  )
  const faltan = new Set()

  for (const fecha of fechas) {
    for (const id of ids) {
      if (!presentes.has(`${fecha}|${id}`)) faltan.add(fecha)
    }
  }

  return [...faltan].sort()
}

/**
 * @param {object[]} regiones
 */
export function construirCatalogoPublico(regiones) {
  return regiones.map(region => ({
    id: region.id,
    nombre: region.nombre,
    slug: region.slug,
    tipo: region.tipo,
    idPadre: region.idPadre,
  }))
}
