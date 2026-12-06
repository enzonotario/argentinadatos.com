const ZONA_HORARIA_ARGENTINA = 'America/Argentina/Buenos_Aires'

/**
 * Formatea un instante como fecha (yyyy-MM-dd) en la zona horaria de Argentina.
 *
 * @param {Date} [fecha]
 * @returns {string}
 */
export function formatearFechaArgentina(fecha = new Date()) {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: ZONA_HORARIA_ARGENTINA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(fecha)

  const obtener = tipo => partes.find(parte => parte.type === tipo)?.value

  return `${obtener('year')}-${obtener('month')}-${obtener('day')}`
}

/**
 * Fecha (yyyy-MM-dd) en la que se actualizó una cotización, en la zona horaria
 * de Argentina. Si no tiene una fecha válida, usa `porDefecto`.
 *
 * @param {object} cotizacion
 * @param {Date} [porDefecto]
 * @returns {string}
 */
export function fechaDeActualizacion(cotizacion, porDefecto = new Date()) {
  const fecha = new Date(cotizacion.fechaActualizacion ?? Number.NaN)

  if (Number.isNaN(fecha.getTime())) {
    return formatearFechaArgentina(porDefecto)
  }

  return formatearFechaArgentina(fecha)
}

/**
 * Fecha común de un conjunto de cotizaciones: la más frecuente. En caso de
 * empate, la más antigua.
 *
 * @param {object[]} cotizaciones
 * @param {Date} [porDefecto]
 * @returns {string | null} `null` si no hay cotizaciones.
 */
export function fechaComunDeCotizaciones(
  cotizaciones,
  porDefecto = new Date(),
) {
  if (cotizaciones.length === 0) {
    return null
  }

  const frecuencias = new Map()

  cotizaciones.forEach(cotizacion => {
    const fecha = fechaDeActualizacion(cotizacion, porDefecto)
    frecuencias.set(fecha, (frecuencias.get(fecha) ?? 0) + 1)
  })

  return [...frecuencias.entries()].sort(
    ([fechaA, cantidadA], [fechaB, cantidadB]) =>
      cantidadB - cantidadA || fechaA.localeCompare(fechaB),
  )[0][0]
}

/**
 * Convierte una fecha (yyyy-MM-dd) de Argentina en un `Date` con el mismo día
 * calendario en la zona horaria del proceso.
 *
 * Los guardadores arman las carpetas con `format` e `isSameDay` de date-fns,
 * que usan la zona horaria del proceso. Si se pasara la medianoche de
 * Argentina como instante, un proceso al oeste de UTC-03 la vería como el día
 * anterior.
 *
 * @param {string} fecha
 * @returns {Date}
 */
export function fechaArgentinaAFecha(fecha) {
  const [anio, mes, dia] = fecha.split('-').map(Number)

  return new Date(anio, mes - 1, dia)
}
