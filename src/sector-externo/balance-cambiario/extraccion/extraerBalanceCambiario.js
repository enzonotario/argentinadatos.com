import {
  API_BASE,
  CONCURRENCIA,
  INTENTOS,
  MESES_RECIENTES,
  PERIODO_DESDE,
  TIMEOUT_MS,
} from '@/sector-externo/balance-cambiario/catalogo.js'

/**
 * @param {number} anio
 * @param {number} mes 1-12
 * @returns {string} YYYYMM
 */
export function periodoDesdePartes(anio, mes) {
  return `${anio}${String(mes).padStart(2, '0')}`
}

/**
 * @param {string} periodo YYYYMM
 * @returns {{ anio: number, mes: number }}
 */
export function partesPeriodo(periodo) {
  const texto = String(periodo)
  if (!/^\d{6}$/.test(texto)) {
    throw new Error(`Periodo inválido: ${periodo}`)
  }
  const anio = Number(texto.slice(0, 4))
  const mes = Number(texto.slice(4, 6))
  if (mes < 1 || mes > 12) {
    throw new Error(`Periodo inválido: ${periodo}`)
  }
  return { anio, mes }
}

/**
 * Primer día del mes en formato YYYY-MM-DD.
 * @param {string} periodo YYYYMM
 * @returns {string}
 */
export function fechaDesdePeriodo(periodo) {
  const { anio, mes } = partesPeriodo(periodo)
  return `${anio}-${String(mes).padStart(2, '0')}-01`
}

/**
 * @param {string} periodo YYYYMM
 * @returns {string} YYYYMM del mes siguiente
 */
export function periodoSiguiente(periodo) {
  const { anio, mes } = partesPeriodo(periodo)
  if (mes === 12) return periodoDesdePartes(anio + 1, 1)
  return periodoDesdePartes(anio, mes + 1)
}

/**
 * @param {string} desde YYYYMM
 * @param {string} hasta YYYYMM inclusive
 * @returns {string[]}
 */
export function listarPeriodos(desde, hasta) {
  const periodos = []
  let actual = desde
  while (actual <= hasta) {
    periodos.push(actual)
    actual = periodoSiguiente(actual)
  }
  return periodos
}

/**
 * Último mes civil conocido (UTC) como YYYYMM.
 * @param {Date} [ahora]
 * @returns {string}
 */
export function periodoActual(ahora = new Date()) {
  return periodoDesdePartes(ahora.getUTCFullYear(), ahora.getUTCMonth() + 1)
}

/**
 * Últimos N meses inclusive hasta `hasta`.
 * @param {string} hasta YYYYMM
 * @param {number} cantidad
 * @returns {string[]}
 */
export function periodosRecientes(hasta, cantidad = MESES_RECIENTES) {
  const todos = listarPeriodos(PERIODO_DESDE, hasta)
  return todos.slice(Math.max(0, todos.length - cantidad))
}

/**
 * @param {unknown} valor
 * @returns {string|null}
 */
export function descripcionRubro(valor) {
  if (!valor || typeof valor !== 'object') return null
  const texto =
    valor['descripción'] ?? valor.descripcion ?? valor.Descripcion ?? null
  if (texto === null || texto === undefined) return null
  const limpio = String(texto).trim()
  return limpio || null
}

/**
 * @param {unknown} nodo
 * @returns {boolean}
 */
function montosTodosCero(nodo) {
  if (!nodo || typeof nodo !== 'object') return true
  if (Number(nodo.monto) !== 0) return false
  const hijos = Array.isArray(nodo.hijos) ? nodo.hijos : []
  return hijos.every(montosTodosCero)
}

/**
 * Meses no publicados traen el árbol completo con todos los montos en 0.
 * @param {{ rubros?: unknown[] }} payload
 * @returns {boolean}
 */
export function esMesPublicado(payload) {
  const rubros = Array.isArray(payload?.rubros) ? payload.rubros : []
  if (!rubros.length) return false
  return !rubros.every(montosTodosCero)
}

/**
 * @param {unknown} payload
 * @param {string} periodoEsperado
 */
export function validarBalance(payload, periodoEsperado) {
  if (!payload || typeof payload !== 'object') {
    throw new Error(
      `Schema inválido del balance cambiario ${periodoEsperado}: respuesta no es un objeto`,
    )
  }

  const periodo = String(payload.periodo ?? '')
  if (periodo !== String(periodoEsperado)) {
    throw new Error(
      `Schema inválido del balance cambiario ${periodoEsperado}: periodo=${periodo}`,
    )
  }

  if (!Array.isArray(payload.rubros)) {
    throw new Error(
      `Schema inválido del balance cambiario ${periodoEsperado}: falta rubros[]`,
    )
  }

  const visitados = new Set()

  function validarNodo(nodo, ruta) {
    if (!nodo || typeof nodo !== 'object') {
      throw new Error(
        `Schema inválido del balance cambiario ${periodoEsperado}: nodo inválido en ${ruta}`,
      )
    }

    const codigo = Number(nodo.codigo)
    if (!Number.isFinite(codigo)) {
      throw new Error(
        `Schema inválido del balance cambiario ${periodoEsperado}: codigo inválido en ${ruta}`,
      )
    }

    if (visitados.has(codigo)) {
      throw new Error(
        `Schema inválido del balance cambiario ${periodoEsperado}: codigo duplicado ${codigo}`,
      )
    }
    visitados.add(codigo)

    if (!Number.isFinite(Number(nodo.monto))) {
      throw new Error(
        `Schema inválido del balance cambiario ${periodoEsperado}: monto inválido en codigo ${codigo}`,
      )
    }

    if (descripcionRubro(nodo) === null) {
      throw new Error(
        `Schema inválido del balance cambiario ${periodoEsperado}: falta descripción en codigo ${codigo}`,
      )
    }

    const hijos = nodo.hijos
    if (hijos === undefined || hijos === null) return
    if (!Array.isArray(hijos)) {
      throw new Error(
        `Schema inválido del balance cambiario ${periodoEsperado}: hijos no es array en codigo ${codigo}`,
      )
    }
    for (let i = 0; i < hijos.length; i++) {
      validarNodo(hijos[i], `${ruta}.hijos[${i}]`)
    }
  }

  for (let i = 0; i < payload.rubros.length; i++) {
    validarNodo(payload.rubros[i], `rubros[${i}]`)
  }
}

/**
 * @template T
 * @param {T[]} items
 * @param {number} concurrencia
 * @param {(item: T, indice: number) => Promise<unknown>} fn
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
 * @param {string} periodo YYYYMM
 * @param {{ fetchImpl?: typeof fetch, intentos?: number, timeoutMs?: number }} [opciones]
 * @returns {Promise<object|null>} null si el mes no está publicado
 */
export async function fetchBalanceMes(
  periodo,
  { fetchImpl = fetch, intentos = INTENTOS, timeoutMs = TIMEOUT_MS } = {},
) {
  const url = `${API_BASE}?periodo=${periodo}`
  let ultimoError = null

  for (let intento = 0; intento < intentos; intento++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)

    try {
      const respuesta = await fetchImpl(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'User-Agent':
            'Mozilla/5.0 (compatible; ArgentinaDatos/1.0; +https://argentinadatos.com)',
        },
        signal: controller.signal,
      })

      if (respuesta.status >= 500) {
        ultimoError = new Error(
          `BCRA balance ${periodo}: HTTP ${respuesta.status}`,
        )
        await new Promise(r => setTimeout(r, esperaBackoff(intento)))
        continue
      }

      if (!respuesta.ok) {
        throw new Error(
          `BCRA balance ${periodo}: HTTP ${respuesta.status}`,
        )
      }

      const payload = await respuesta.json()
      validarBalance(payload, periodo)

      if (!esMesPublicado(payload)) return null
      return payload
    } catch (error) {
      const abortado =
        error?.name === 'AbortError' ||
        /aborted|timeout|ETIMEDOUT|ECONNRESET|ENOTFOUND|fetch failed/i.test(
          String(error?.message || error),
        )
      const reintentable = abortado || /HTTP 5\d\d/.test(String(error?.message))

      ultimoError = error instanceof Error ? error : new Error(String(error))

      if (!reintentable || intento === intentos - 1) {
        throw ultimoError
      }

      await new Promise(r => setTimeout(r, esperaBackoff(intento)))
    } finally {
      clearTimeout(timer)
    }
  }

  throw ultimoError || new Error(`BCRA balance ${periodo}: fallo desconocido`)
}

/**
 * Decide qué periodos consultar.
 * Incremental: últimos N meses + faltantes. Full: todos desde PERIODO_DESDE.
 *
 * @param {{
 *   fechasExistentes?: Iterable<string>,
 *   ahora?: Date,
 *   forzarFull?: boolean,
 * }} [opciones]
 * @returns {string[]} periodos YYYYMM a consultar
 */
export function periodosAConsultar({
  fechasExistentes = [],
  ahora = new Date(),
  forzarFull = false,
} = {}) {
  const hasta = periodoActual(ahora)
  const existentes = new Set(
    [...fechasExistentes].map(fecha => {
      const m = String(fecha).match(/^(\d{4})-(\d{2})/)
      if (!m) return null
      return `${m[1]}${m[2]}`
    }).filter(Boolean),
  )

  if (forzarFull || existentes.size === 0) {
    return listarPeriodos(PERIODO_DESDE, hasta)
  }

  const todos = listarPeriodos(PERIODO_DESDE, hasta)
  const faltantes = todos.filter(p => !existentes.has(p))
  const recientes = periodosRecientes(hasta, MESES_RECIENTES)
  return [...new Set([...faltantes, ...recientes])].sort()
}

/**
 * @param {string[]} periodos
 * @param {{
 *   fetchImpl?: typeof fetch,
 *   concurrencia?: number,
 *   onProgreso?: (info: { hechos: number, total: number, periodo: string, publicado: boolean }) => void,
 * }} [opciones]
 * @returns {Promise<Map<string, object>>} periodo → payload publicado
 */
export async function extraerBalances(
  periodos,
  {
    fetchImpl = fetch,
    concurrencia = CONCURRENCIA,
    onProgreso = null,
  } = {},
) {
  const publicados = new Map()
  let hechos = 0

  await mapPool(periodos, concurrencia, async periodo => {
    const payload = await fetchBalanceMes(periodo, { fetchImpl })
    if (payload) publicados.set(periodo, payload)
    hechos += 1
    if (onProgreso) {
      onProgreso({
        hechos,
        total: periodos.length,
        periodo,
        publicado: Boolean(payload),
      })
    }
  })

  return publicados
}
