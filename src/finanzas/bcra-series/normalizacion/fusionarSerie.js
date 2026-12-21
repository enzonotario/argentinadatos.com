import { format, subDays, subMonths } from 'date-fns'

/**
 * Fusiona puntos por fecha: los nuevos pisan valores existentes (revisiones BCRA).
 * @param {Array<{fecha: string, valor: number}>} existentes
 * @param {Array<{fecha: string, valor: number}>} nuevos
 */
export function fusionarSeriePorFecha(existentes = [], nuevos = []) {
  const porFecha = new Map()

  for (const item of existentes) {
    if (!item?.fecha) continue
    porFecha.set(item.fecha, {
      fecha: item.fecha,
      valor: item.valor,
    })
  }

  for (const item of nuevos) {
    if (!item?.fecha) continue
    porFecha.set(item.fecha, {
      fecha: item.fecha,
      valor: item.valor,
    })
  }

  return [...porFecha.values()].sort((a, b) => a.fecha.localeCompare(b.fecha))
}

/**
 * Ventana incremental según periodicidad.
 * @param {{periodicidad: 'D'|'M', desde: string}} serie
 * @param {{tieneHistorial: boolean, ahora?: Date, diasRecientes?: number, mesesRecientes?: number}} opts
 */
export function rangoConsulta(serie, opts) {
  const ahora = opts.ahora || new Date()
  const hasta = format(ahora, 'yyyy-MM-dd')

  if (!opts.tieneHistorial) {
    return { desde: serie.desde, hasta, modo: 'full' }
  }

  if (serie.periodicidad === 'M') {
    const meses = opts.mesesRecientes ?? 4
    return {
      desde: format(subMonths(ahora, meses), 'yyyy-MM-dd'),
      hasta,
      modo: 'incremental',
    }
  }

  const dias = opts.diasRecientes ?? 45
  return {
    desde: format(subDays(ahora, dias), 'yyyy-MM-dd'),
    hasta,
    modo: 'incremental',
  }
}
