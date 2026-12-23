import {
  API_DEMANDA_FECHA,
  API_GENERACION,
  API_REGIONES,
  CONCURRENCIA,
  ID_SADI,
  INTENTOS,
  TIMEOUT_MS,
} from '@/energia/cammesa/catalogo.js'
import {
  listarFechas,
  sumarDias,
} from '@/energia/cammesa/normalizacion/fechas.js'

const USER_AGENT =
  'Mozilla/5.0 (compatible; ArgentinaDatos/1.0; +https://argentinadatos.com)'

/**
 * @param {unknown[]} items
 * @param {number} concurrencia
 * @param {(item: unknown, indice: number) => Promise<unknown>} fn
 */
export async function mapPool(items, concurrencia, fn) {
  const salida = new Array(items.length)
  let siguiente = 0

  async function worker() {
    while (siguiente < items.length) {
      const indice = siguiente
      siguiente += 1
      salida[indice] = await fn(items[indice], indice)
    }
  }

  const n = Math.max(1, Math.min(concurrencia, items.length || 1))
  if (!items.length) return salida
  await Promise.all(Array.from({ length: n }, () => worker()))
  return salida
}

/**
 * @param {number} intento 0-based
 * @returns {number}
 */
function esperaBackoff(intento) {
  return 500 * 2 ** intento
}

/**
 * @param {string} url
 * @param {{ fetchImpl?: typeof fetch, intentos?: number, timeoutMs?: number, recurso: string }} opciones
 */
export async function fetchJsonCammesa(
  url,
  { fetchImpl = fetch, intentos = INTENTOS, timeoutMs = TIMEOUT_MS, recurso },
) {
  let ultimoError = null

  for (let intento = 0; intento < intentos; intento++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)

    try {
      const respuesta = await fetchImpl(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'User-Agent': USER_AGENT,
        },
        signal: controller.signal,
      })

      // CAMMESA occasionally answers 400 under load for a request that later succeeds.
      if (
        respuesta.status === 400 ||
        respuesta.status === 429 ||
        respuesta.status >= 500
      ) {
        ultimoError = new Error(`CAMMESA ${recurso}: HTTP ${respuesta.status}`)
        await new Promise(r => setTimeout(r, esperaBackoff(intento)))
        continue
      }

      if (!respuesta.ok) {
        throw new Error(`CAMMESA ${recurso}: HTTP ${respuesta.status}`)
      }

      return await respuesta.json()
    } catch (error) {
      const abortado =
        error?.name === 'AbortError' ||
        /aborted|timeout|ETIMEDOUT|ECONNRESET|ENOTFOUND|fetch failed/i.test(
          String(error?.message || error),
        )
      const reintentable =
        abortado || /HTTP (400|429|5\d\d)/.test(String(error?.message))

      ultimoError = error instanceof Error ? error : new Error(String(error))

      if (!reintentable || intento === intentos - 1) {
        throw ultimoError
      }

      await new Promise(r => setTimeout(r, esperaBackoff(intento)))
    } finally {
      clearTimeout(timer)
    }
  }

  throw ultimoError || new Error(`CAMMESA ${recurso}: fallo desconocido`)
}

/**
 * @param {unknown} payload
 * @returns {object[]}
 */
export function validarRegiones(payload) {
  if (!Array.isArray(payload) || !payload.length) {
    throw new Error('Schema inválido de RegionesDemanda: se esperaba un array')
  }

  for (let i = 0; i < payload.length; i++) {
    const fila = payload[i]
    if (!fila || typeof fila !== 'object') {
      throw new Error(`Schema inválido de RegionesDemanda en índice ${i}`)
    }
    if (!Number.isFinite(Number(fila.id))) {
      throw new Error(`Schema inválido de RegionesDemanda: id en índice ${i}`)
    }
    if (!String(fila.nombre ?? '').trim()) {
      throw new Error(
        `Schema inválido de RegionesDemanda: nombre en índice ${i}`,
      )
    }
  }

  return payload
}

/**
 * @param {unknown} payload
 * @param {string} recurso
 * @returns {object[]}
 */
export function validarSerieIntradia(payload, recurso) {
  if (!Array.isArray(payload)) {
    throw new Error(`Schema inválido de ${recurso}: se esperaba un array`)
  }

  for (let i = 0; i < payload.length; i++) {
    const fila = payload[i]
    if (!fila || typeof fila !== 'object' || !fila.fecha) {
      throw new Error(`Schema inválido de ${recurso} en índice ${i}`)
    }
  }

  return payload
}

/**
 * @param {{ fetchImpl?: typeof fetch }} [opciones]
 */
export async function extraerRegiones({ fetchImpl = fetch } = {}) {
  const payload = await fetchJsonCammesa(API_REGIONES, {
    fetchImpl,
    recurso: 'RegionesDemanda',
  })
  return validarRegiones(payload)
}

/**
 * @param {string} fecha YYYY-MM-DD
 * @param {number} idRegion
 * @param {{ fetchImpl?: typeof fetch }} [opciones]
 */
export async function extraerDemandaFecha(
  fecha,
  idRegion,
  { fetchImpl = fetch } = {},
) {
  const url = `${API_DEMANDA_FECHA}?fecha=${fecha}&id_region=${idRegion}`
  const payload = await fetchJsonCammesa(url, {
    fetchImpl,
    recurso: `demanda ${fecha} ${idRegion}`,
  })
  return validarSerieIntradia(payload, `demanda ${fecha} ${idRegion}`)
}

/**
 * Today's generation only; CAMMESA ignores a fecha query param.
 * @param {number} idRegion
 * @param {{ fetchImpl?: typeof fetch }} [opciones]
 */
export async function extraerGeneracionHoy(
  idRegion,
  { fetchImpl = fetch } = {},
) {
  const url = `${API_GENERACION}?id_region=${idRegion}`
  const payload = await fetchJsonCammesa(url, {
    fetchImpl,
    recurso: `generacion ${idRegion}`,
  })
  return validarSerieIntradia(payload, `generacion ${idRegion}`)
}

/**
 * @param {string} fecha
 * @param {{ fetchImpl?: typeof fetch, idRegion?: number }} [opciones]
 */
export async function tieneDemanda(
  fecha,
  { fetchImpl = fetch, idRegion = ID_SADI } = {},
) {
  const serie = await extraerDemandaFecha(fecha, idRegion, { fetchImpl })
  return serie.length > 0
}

/**
 * Binary-search the earliest date with SADI demand still published by CAMMESA.
 * @param {{
 *   fetchImpl?: typeof fetch,
 *   hasta: string,
 *   diasMax?: number,
 * }} opciones
 * @returns {Promise<string|null>}
 */
export async function encontrarFechaMasAntigua({
  fetchImpl = fetch,
  hasta,
  diasMax = 400,
} = {}) {
  let derecha = hasta
  if (!(await tieneDemanda(derecha, { fetchImpl }))) {
    derecha = sumarDias(hasta, -1)
    if (!(await tieneDemanda(derecha, { fetchImpl }))) return null
  }

  let izquierda = sumarDias(derecha, -diasMax)
  while ((await tieneDemanda(izquierda, { fetchImpl })) && diasMax < 800) {
    diasMax += 30
    izquierda = sumarDias(derecha, -diasMax)
  }

  if (await tieneDemanda(izquierda, { fetchImpl })) {
    return izquierda
  }

  while (sumarDias(izquierda, 1) < derecha) {
    const medio = puntoMedio(izquierda, derecha)
    if (await tieneDemanda(medio, { fetchImpl })) derecha = medio
    else izquierda = medio
  }

  return derecha
}

/**
 * @param {string} desde
 * @param {string} hasta
 */
function puntoMedio(desde, hasta) {
  const fechas = listarFechas(desde, hasta)
  return fechas[Math.floor(fechas.length / 2)]
}

/**
 * @param {Array<{ fecha: string, idRegion: number }>} pedidos
 * @param {{
 *   fetchImpl?: typeof fetch,
 *   concurrencia?: number,
 *   onProgreso?: (info: { hechos: number, total: number, fecha: string, idRegion: number, muestras: number }) => void,
 *   onPunto?: (info: { fecha: string, idRegion: number, puntos: object[] }) => void,
 * }} [opciones]
 */
export async function extraerDemandas(
  pedidos,
  {
    fetchImpl = fetch,
    concurrencia = CONCURRENCIA,
    onProgreso = null,
    onPunto = null,
  } = {},
) {
  let hechos = 0
  return mapPool(pedidos, concurrencia, async pedido => {
    const puntos = await extraerDemandaFecha(pedido.fecha, pedido.idRegion, {
      fetchImpl,
    })
    hechos += 1
    if (onPunto) {
      onPunto({
        fecha: pedido.fecha,
        idRegion: pedido.idRegion,
        puntos,
      })
    }
    if (onProgreso) {
      onProgreso({
        hechos,
        total: pedidos.length,
        fecha: pedido.fecha,
        idRegion: pedido.idRegion,
        muestras: puntos.length,
      })
    }
    return { ...pedido, puntos }
  })
}

/**
 * @param {number[]} ids
 * @param {{ fetchImpl?: typeof fetch, concurrencia?: number }} [opciones]
 */
export async function extraerGeneracionesHoy(
  ids,
  { fetchImpl = fetch, concurrencia = CONCURRENCIA } = {},
) {
  const filas = await mapPool(ids, concurrencia, async idRegion => {
    const puntos = await extraerGeneracionHoy(idRegion, { fetchImpl })
    return { idRegion, puntos }
  })
  return filas
}
