import {
  construirCatalogoPublico,
  indexarCatalogo,
  resolverEstacion,
} from '@/clima/smn/normalizacion/estaciones.js'

function enriquecer(nombre, indice) {
  const match = resolverEstacion(nombre, indice)
  return {
    slug: match.slug,
    provincia: match.provincia,
    lat: match.lat,
    lon: match.lon,
  }
}

/**
 * Latest observation per station, enriched with catalog coordinates.
 * @param {object[]} observaciones
 * @param {object[]} catalogo
 */
export function construirEstadoTiempo(observaciones, catalogo) {
  const indice = indexarCatalogo(catalogo)
  return (observaciones || []).map(fila => ({
    estacion: fila.estacion,
    ...enriquecer(fila.estacion, indice),
    fecha: fila.fecha,
    hora: fila.hora,
    estadoCielo: fila.estadoCielo,
    visibilidadKm: fila.visibilidadKm,
    temperatura: fila.temperatura,
    sensacionTermica: fila.sensacionTermica,
    humedad: fila.humedad,
    vientoDireccion: fila.vientoDireccion,
    vientoVelocidad: fila.vientoVelocidad,
    presion: fila.presion,
  }))
}

/**
 * 5-day forecast grouped by station.
 * @param {Array<{ estacion: string, pronostico: object[] }>} bloques
 * @param {object[]} catalogo
 */
export function construirPronostico(bloques, catalogo) {
  const indice = indexarCatalogo(catalogo)
  return (bloques || []).map(bloque => ({
    estacion: bloque.estacion,
    ...enriquecer(bloque.estacion, indice),
    pronostico: bloque.pronostico,
  }))
}

/**
 * Compact daily max/min history grouped by station.
 * Incoming SMN rows win for the same date+slug.
 * @param {object[]} existentes previously published grouped series
 * @param {object[]} nuevos parsed regtemp rows
 * @param {object[]} catalogo
 */
export function fusionarTemperaturas(existentes, nuevos, catalogo) {
  const indice = indexarCatalogo(catalogo)
  const porSlug = new Map()

  function asegurar(nombre) {
    const match = resolverEstacion(nombre, indice)
    const slug = match.slug
    if (!porSlug.has(slug)) {
      porSlug.set(slug, {
        slug,
        estacion: match.estacionCatalogo || nombre,
        provincia: match.provincia,
        lat: match.lat,
        lon: match.lon,
        porFecha: new Map(),
      })
    }
    return porSlug.get(slug)
  }

  for (const grupo of existentes || []) {
    if (!grupo?.slug) continue
    const dest = asegurar(grupo.estacion || grupo.slug)
    dest.slug = grupo.slug
    dest.estacion = grupo.estacion || dest.estacion
    dest.provincia = grupo.provincia ?? dest.provincia
    dest.lat = grupo.lat ?? dest.lat
    dest.lon = grupo.lon ?? dest.lon
    for (const punto of grupo.serie || []) {
      if (!punto?.fecha) continue
      dest.porFecha.set(punto.fecha, {
        fecha: punto.fecha,
        temperaturaMaxima: punto.temperaturaMaxima ?? null,
        temperaturaMinima: punto.temperaturaMinima ?? null,
      })
    }
  }

  for (const fila of nuevos || []) {
    if (!fila?.fecha || !fila?.estacion) continue
    if (fila.temperaturaMaxima == null && fila.temperaturaMinima == null) {
      continue
    }
    const dest = asegurar(fila.estacion)
    dest.porFecha.set(fila.fecha, {
      fecha: fila.fecha,
      temperaturaMaxima: fila.temperaturaMaxima ?? null,
      temperaturaMinima: fila.temperaturaMinima ?? null,
    })
  }

  return [...porSlug.values()]
    .map(grupo => ({
      slug: grupo.slug,
      estacion: grupo.estacion,
      provincia: grupo.provincia,
      lat: grupo.lat,
      lon: grupo.lon,
      serie: [...grupo.porFecha.values()].sort((a, b) =>
        a.fecha.localeCompare(b.fecha),
      ),
    }))
    .filter(grupo => grupo.serie.length)
    .sort((a, b) => a.slug.localeCompare(b.slug))
}

/**
 * @param {object[]} serieAgrupada
 */
export function coberturaTemperaturas(serieAgrupada) {
  const fechas = []
  let filas = 0
  for (const grupo of serieAgrupada || []) {
    for (const punto of grupo.serie || []) {
      if (punto?.fecha) fechas.push(punto.fecha)
      filas += 1
    }
  }
  fechas.sort()
  return {
    desde: fechas[0] || null,
    hasta: fechas[fechas.length - 1] || null,
    filas,
    estaciones: (serieAgrupada || []).length,
  }
}

export { construirCatalogoPublico }
