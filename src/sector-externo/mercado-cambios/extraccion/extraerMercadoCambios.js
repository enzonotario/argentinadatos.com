import {
  API_MERCADO,
  API_SECTORES,
  CONCURRENCIA,
  INTENTOS,
  TIMEOUT_MS,
} from '@/sector-externo/mercado-cambios/catalogo.js'
import {
  descripcionRubro,
  esMesPublicado,
  fechaDesdePeriodo,
  mapPool,
  partesPeriodo,
  periodosAConsultar,
} from '@/sector-externo/balance-cambiario/extraccion/extraerBalanceCambiario.js'

export {
  descripcionRubro,
  esMesPublicado,
  fechaDesdePeriodo,
  mapPool,
  partesPeriodo,
  periodosAConsultar,
}

const USER_AGENT =
  'Mozilla/5.0 (compatible; ArgentinaDatos/1.0; +https://argentinadatos.com)'

/**
 * @param {number} intento 0-based
 * @returns {number}
 */
function esperaBackoff(intento) {
  return 500 * 2 ** intento
}

/**
 * @param {unknown} payload
 * @param {string} periodoEsperado
 * @param {string} recurso
 */
export function validarArbolMensual(payload, periodoEsperado, recurso) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error(
      `Schema inválido de ${recurso} ${periodoEsperado}: respuesta no es un objeto`,
    )
  }

  const periodo = String(payload.periodo ?? '')
  if (periodo !== String(periodoEsperado)) {
    throw new Error(
      `Schema inválido de ${recurso} ${periodoEsperado}: periodo=${periodo}`,
    )
  }

  if (!Array.isArray(payload.rubros)) {
    throw new Error(
      `Schema inválido de ${recurso} ${periodoEsperado}: falta rubros[]`,
    )
  }

  const visitados = new Set()

  function validarNodo(nodo, ruta) {
    if (!nodo || typeof nodo !== 'object') {
      throw new Error(
        `Schema inválido de ${recurso} ${periodoEsperado}: nodo inválido en ${ruta}`,
      )
    }

    const codigo = Number(nodo.codigo)
    if (!Number.isFinite(codigo)) {
      throw new Error(
        `Schema inválido de ${recurso} ${periodoEsperado}: codigo inválido en ${ruta}`,
      )
    }

    if (visitados.has(codigo)) {
      throw new Error(
        `Schema inválido de ${recurso} ${periodoEsperado}: codigo duplicado ${codigo}`,
      )
    }
    visitados.add(codigo)

    if (!Number.isFinite(Number(nodo.monto))) {
      throw new Error(
        `Schema inválido de ${recurso} ${periodoEsperado}: monto inválido en codigo ${codigo}`,
      )
    }

    if (descripcionRubro(nodo) === null) {
      throw new Error(
        `Schema inválido de ${recurso} ${periodoEsperado}: falta descripción en codigo ${codigo}`,
      )
    }

    const hijos = nodo.hijos
    if (hijos === undefined || hijos === null) return
    if (!Array.isArray(hijos)) {
      throw new Error(
        `Schema inválido de ${recurso} ${periodoEsperado}: hijos no es array en codigo ${codigo}`,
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
 * Unpublished sector months are either [] or a full tree of zeros.
 * @param {unknown} payload
 * @returns {boolean}
 */
export function esMesPublicadoSectores(payload) {
  if (!Array.isArray(payload) || !payload.length) return false
  const grupos = payload[0]
  const sectores = Array.isArray(grupos?.Sectores) ? grupos.Sectores : []
  if (!sectores.length) return false
  return !sectores.every(montosTodosCero)
}

/**
 * @param {unknown} payload
 * @param {string} periodoEsperado
 */
export function validarSectores(payload, periodoEsperado) {
  if (!Array.isArray(payload)) {
    throw new Error(
      `Schema inválido de sectores ${periodoEsperado}: respuesta no es un array`,
    )
  }

  if (!payload.length) return

  const grupo = payload[0]
  if (!grupo || typeof grupo !== 'object') {
    throw new Error(
      `Schema inválido de sectores ${periodoEsperado}: grupo inválido`,
    )
  }

  const periodo = String(grupo.periodo ?? '')
  if (periodo !== String(periodoEsperado)) {
    throw new Error(
      `Schema inválido de sectores ${periodoEsperado}: periodo=${periodo}`,
    )
  }

  if (!Array.isArray(grupo.Sectores)) {
    throw new Error(
      `Schema inválido de sectores ${periodoEsperado}: falta Sectores[]`,
    )
  }

  function validarNodo(nodo, ruta) {
    if (!nodo || typeof nodo !== 'object') {
      throw new Error(
        `Schema inválido de sectores ${periodoEsperado}: nodo inválido en ${ruta}`,
      )
    }

    if (!Number.isFinite(Number(nodo.sector))) {
      throw new Error(
        `Schema inválido de sectores ${periodoEsperado}: sector inválido en ${ruta}`,
      )
    }

    if (!Number.isFinite(Number(nodo.codigo))) {
      throw new Error(
        `Schema inválido de sectores ${periodoEsperado}: codigo inválido en ${ruta}`,
      )
    }

    if (!Number.isFinite(Number(nodo.monto))) {
      throw new Error(
        `Schema inválido de sectores ${periodoEsperado}: monto inválido en ${ruta}`,
      )
    }

    if (descripcionRubro(nodo) === null) {
      throw new Error(
        `Schema inválido de sectores ${periodoEsperado}: falta descripción en ${ruta}`,
      )
    }

    const hijos = nodo.hijos
    if (hijos === undefined || hijos === null) return
    if (!Array.isArray(hijos)) {
      throw new Error(
        `Schema inválido de sectores ${periodoEsperado}: hijos no es array en ${ruta}`,
      )
    }
    for (let i = 0; i < hijos.length; i++) {
      validarNodo(hijos[i], `${ruta}.hijos[${i}]`)
    }
  }

  for (let i = 0; i < grupo.Sectores.length; i++) {
    validarNodo(grupo.Sectores[i], `Sectores[${i}]`)
  }
}

/**
 * @param {string} url
 * @param {{ fetchImpl?: typeof fetch, intentos?: number, timeoutMs?: number, recurso: string, periodo: string }} opciones
 */
async function fetchJsonBcra(
  url,
  {
    fetchImpl = fetch,
    intentos = INTENTOS,
    timeoutMs = TIMEOUT_MS,
    recurso,
    periodo,
  },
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

      if (respuesta.status >= 500) {
        ultimoError = new Error(
          `BCRA ${recurso} ${periodo}: HTTP ${respuesta.status}`,
        )
        await new Promise(r => setTimeout(r, esperaBackoff(intento)))
        continue
      }

      if (!respuesta.ok) {
        throw new Error(`BCRA ${recurso} ${periodo}: HTTP ${respuesta.status}`)
      }

      return await respuesta.json()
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

  throw (
    ultimoError || new Error(`BCRA ${recurso} ${periodo}: fallo desconocido`)
  )
}

/**
 * @param {string} periodo YYYYMM
 * @param {{ fetchImpl?: typeof fetch, intentos?: number, timeoutMs?: number }} [opciones]
 * @returns {Promise<object|null>}
 */
export async function fetchMercadoMes(
  periodo,
  { fetchImpl = fetch, intentos = INTENTOS, timeoutMs = TIMEOUT_MS } = {},
) {
  const payload = await fetchJsonBcra(`${API_MERCADO}?periodo=${periodo}`, {
    fetchImpl,
    intentos,
    timeoutMs,
    recurso: 'mercado',
    periodo,
  })
  validarArbolMensual(payload, periodo, 'mercado de cambios')
  if (!esMesPublicado(payload)) return null
  return payload
}

/**
 * @param {string} periodo YYYYMM
 * @param {{ fetchImpl?: typeof fetch, intentos?: number, timeoutMs?: number }} [opciones]
 * @returns {Promise<object[]|null>}
 */
export async function fetchSectoresMes(
  periodo,
  { fetchImpl = fetch, intentos = INTENTOS, timeoutMs = TIMEOUT_MS } = {},
) {
  const payload = await fetchJsonBcra(`${API_SECTORES}?periodo=${periodo}`, {
    fetchImpl,
    intentos,
    timeoutMs: Math.max(timeoutMs, 60_000),
    recurso: 'sectores',
    periodo,
  })
  validarSectores(payload, periodo)
  if (!esMesPublicadoSectores(payload)) return null
  return payload
}

/**
 * @param {string[]} periodos
 * @param {{
 *   fetchImpl?: typeof fetch,
 *   concurrencia?: number,
 *   onProgreso?: (info: { hechos: number, total: number, periodo: string, publicado: boolean }) => void,
 * }} [opciones]
 * @returns {Promise<Map<string, object>>}
 */
export async function extraerMercados(
  periodos,
  { fetchImpl = fetch, concurrencia = CONCURRENCIA, onProgreso = null } = {},
) {
  const publicados = new Map()
  let hechos = 0

  await mapPool(periodos, concurrencia, async periodo => {
    const payload = await fetchMercadoMes(periodo, { fetchImpl })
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

/**
 * @param {string[]} periodos
 * @param {{
 *   fetchImpl?: typeof fetch,
 *   concurrencia?: number,
 *   onProgreso?: (info: { hechos: number, total: number, periodo: string, publicado: boolean }) => void,
 * }} [opciones]
 * @returns {Promise<Map<string, object[]>>}
 */
export async function extraerSectores(
  periodos,
  { fetchImpl = fetch, concurrencia = CONCURRENCIA, onProgreso = null } = {},
) {
  const publicados = new Map()
  let hechos = 0

  await mapPool(periodos, concurrencia, async periodo => {
    const payload = await fetchSectoresMes(periodo, { fetchImpl })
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
