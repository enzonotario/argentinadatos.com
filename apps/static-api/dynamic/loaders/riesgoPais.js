const AMBITO_RIESGO_PAIS_URL =
  'https://mercados.ambito.com/riesgopais/variacion-ultimo'

const DEFAULT_TIMEOUT_MS = 10_000

// Ámbito bloquea con 403 los User-Agent de herramientas (curl, etc.) en sus
// endpoints históricos. El endpoint intradiario hoy responde sin headers, pero
// mandamos los mismos que el navegador para no depender de esa excepción.
const AMBITO_HEADERS = {
  Accept: 'application/json',
  Referer: 'https://www.ambito.com/',
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
}

/**
 * Ámbito devuelve números como texto, con coma decimal ("906", "7155,00").
 * Devuelve null si no se puede interpretar.
 *
 * @param {unknown} value
 * @returns {number | null}
 */
export function parseNumeroArgentino(value) {
  const texto = String(value ?? '')
    .trim()
    .replace('%', '')
    .replace('−', '-')

  if (!texto) return null

  const normalizado = texto.includes(',')
    ? texto.replace(/\./g, '').replace(',', '.')
    : texto

  const numero = Number(normalizado)
  return Number.isFinite(numero) ? numero : null
}

/**
 * "09-12-2026" → "2026-12-09". Devuelve null si el formato no coincide.
 *
 * @param {unknown} value
 * @returns {string | null}
 */
export function parseFechaArgentina(value) {
  const match = String(value ?? '').match(/^(\d{2})-(\d{2})-(\d{4})$/)
  if (!match) return null

  const [, dia, mes, anio] = match
  return `${anio}-${mes}-${dia}`
}

/**
 * Normaliza la respuesta de `/riesgopais/variacion-ultimo`.
 *
 * `fechaActualizacion` es el momento de la consulta a Ámbito, no la hora de
 * actualización de la fuente (Ámbito no la publica).
 *
 * @param {{ ultimo?: unknown, fecha?: unknown, variacion?: unknown }} payload
 * @param {Date} [consultadoEn]
 */
export function parseRiesgoPaisActual(payload, consultadoEn = new Date()) {
  const valor = parseNumeroArgentino(payload?.ultimo)
  const fecha = parseFechaArgentina(payload?.fecha)

  if (valor === null || fecha === null) {
    throw new Error('Respuesta inesperada de Ámbito para riesgo país')
  }

  return {
    valor,
    fecha,
    variacionPorcentual: parseNumeroArgentino(payload?.variacion),
    fechaActualizacion: consultadoEn.toISOString(),
  }
}

/**
 * Último valor de riesgo país publicado por Ámbito, incluido el intradiario.
 *
 * Reintenta una vez porque el WAF de Ámbito devuelve 403 intermitentes.
 *
 * @param {{ fetchImpl?: typeof fetch, now?: () => Date, timeoutMs?: number, attempts?: number, retryDelayMs?: number }} [options]
 */
export async function loadRiesgoPaisActual(options = {}) {
  const {
    fetchImpl = fetch,
    now = () => new Date(),
    timeoutMs = DEFAULT_TIMEOUT_MS,
    attempts = 2,
    retryDelayMs = 250,
  } = options

  let ultimoError

  for (let intento = 1; intento <= attempts; intento += 1) {
    try {
      const response = await fetchImpl(AMBITO_RIESGO_PAIS_URL, {
        headers: AMBITO_HEADERS,
        signal: AbortSignal.timeout(timeoutMs),
      })

      if (!response.ok) {
        throw new Error(`Ámbito respondió ${response.status}`)
      }

      return parseRiesgoPaisActual(await response.json(), now())
    } catch (error) {
      ultimoError = error
      if (intento < attempts) {
        await new Promise(resolve => setTimeout(resolve, retryDelayMs))
      }
    }
  }

  throw ultimoError
}
