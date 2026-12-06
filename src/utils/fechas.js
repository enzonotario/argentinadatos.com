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
 * @returns {string}
 */
export function fechaComunDeCotizaciones(
  cotizaciones,
  porDefecto = new Date(),
) {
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
 * Convierte una fecha (yyyy-MM-dd) de Argentina al inicio de ese día.
 *
 * @param {string} fecha
 * @returns {Date}
 */
export function fechaArgentinaAFecha(fecha) {
  return new Date(`${fecha}T00:00:00-03:00`)
}
