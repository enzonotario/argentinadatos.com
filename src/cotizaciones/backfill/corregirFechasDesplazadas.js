/**
 * Corrige el desplazamiento +1 día en cotizaciones (dolarapi.com#85).
 *
 * Desde mediados de septiembre de 2026, el cron guardó el cierre de d-1 bajo
 * la fecha d. La corrección es: valor(d) ← valor(d+1) para d >= desde.
 */

export const FECHA_INICIO_DESPLAZAMIENTO = '2026-09-13'

/**
 * @param {string} fecha yyyy-MM-dd
 * @returns {string}
 */
export function restarUnDia(fecha) {
  const [anio, mes, dia] = fecha.split('-').map(Number)
  const date = new Date(Date.UTC(anio, mes - 1, dia))
  date.setUTCDate(date.getUTCDate() - 1)

  return date.toISOString().slice(0, 10)
}

/**
 * @param {string} fecha yyyy-MM-dd
 * @returns {string}
 */
export function sumarUnDia(fecha) {
  const [anio, mes, dia] = fecha.split('-').map(Number)
  const date = new Date(Date.UTC(anio, mes - 1, dia))
  date.setUTCDate(date.getUTCDate() + 1)

  return date.toISOString().slice(0, 10)
}

/**
 * Reescribe el campo `fecha` de un ítem o lista de ítems.
 *
 * @param {object | object[]} contenido
 * @param {string} fecha
 */
export function conFecha(contenido, fecha) {
  if (Array.isArray(contenido)) {
    return contenido.map(item => ({ ...item, fecha }))
  }

  return { ...contenido, fecha }
}

/**
 * Desplaza un mapa fecha → contenido: destino d recibe el contenido de d+1.
 *
 * @param {Map<string, object | object[]>} porFecha
 * @param {string} [desde]
 * @returns {{ corregido: Map<string, object | object[]>, eliminadas: string[] }}
 */
export function desplazarMapaPorFecha(
  porFecha,
  desde = FECHA_INICIO_DESPLAZAMIENTO,
) {
  const fechas = [...porFecha.keys()].filter(fecha => fecha >= desde).sort()
  const corregido = new Map()
  const eliminadas = []

  for (const fecha of fechas) {
    const fuente = sumarUnDia(fecha)
    if (!porFecha.has(fuente)) {
      continue
    }

    corregido.set(fecha, conFecha(porFecha.get(fuente), fecha))
  }

  const ultimaCorregida = [...corregido.keys()].sort().at(-1)

  for (const fecha of fechas) {
    if (corregido.has(fecha)) {
      continue
    }

    // Sin d+1 al final del rango: sobra el sello corrido. En un hueco
    // intermedio no hay mejor dato; se conserva el archivo.
    if (ultimaCorregida && fecha > ultimaCorregida) {
      eliminadas.push(fecha)
      continue
    }

    corregido.set(fecha, porFecha.get(fecha))
  }

  return { corregido, eliminadas }
}

/**
 * Corrige un histórico en memoria: ítems con fecha >= desde pasan a fecha-1.
 * Si hay colisión con un ítem previo, gana el desplazado.
 *
 * @template {object} T
 * @param {T[]} items
 * @param {(item: T) => string} clave
 * @param {string} [desde]
 * @returns {T[]}
 */
export function corregirHistoricoDesplazado(
  items,
  clave,
  desde = FECHA_INICIO_DESPLAZAMIENTO,
) {
  const porClave = new Map()

  for (const item of items) {
    if (item.fecha < desde) {
      porClave.set(clave(item), item)
      continue
    }

    const fecha = restarUnDia(item.fecha)
    porClave.set(clave({ ...item, fecha }), { ...item, fecha })
  }

  return [...porClave.values()].sort((a, b) => {
    const porFecha = a.fecha.localeCompare(b.fecha)
    if (porFecha !== 0) {
      return porFecha
    }

    return clave(a).localeCompare(clave(b))
  })
}
