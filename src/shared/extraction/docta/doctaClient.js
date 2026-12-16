/**
 * Minimal client for the official Docta Capital API.
 *
 * - Auth: OAuth2 client credentials (`POST /api/v1/auth/token`, no trailing slash).
 * - The access token is cached in memory until shortly before it expires, so
 *   several calls in the same run only spend one token request.
 * - The basic plan is heavily rate limited (10 req/min, 15 req/day): callers
 *   should batch tickers and avoid unnecessary requests.
 */

export const DOCTA_API_BASE_URL = 'https://api.doctacapital.com.ar'

const DOCTA_TOKEN_PATH = '/api/v1/auth/token'

/** Refresh the token this many ms before its declared expiration. */
const MARGEN_EXPIRACION_MS = 60_000

let tokenCache = null

let solicitudesRealizadas = 0

export class DoctaApiError extends Error {
  constructor(message, { status = null, path = null, detail = null } = {}) {
    super(message)
    this.name = 'DoctaApiError'
    this.status = status
    this.path = path
    this.detail = detail
  }
}

function credencialesDocta() {
  return {
    clientId: import.meta.env.VITE_DOCTA_CLIENT_ID,
    clientSecret: import.meta.env.VITE_DOCTA_CLIENT_SECRET,
  }
}

export function tieneCredencialesDocta() {
  const { clientId, clientSecret } = credencialesDocta()

  return Boolean(clientId) && Boolean(clientSecret)
}

/** Clears the in-memory token (useful for tests). */
export function reiniciarTokenDocta() {
  tokenCache = null
}

/** Number of HTTP requests sent to Docta by this process (budget tracking). */
export function contarSolicitudesDocta() {
  return solicitudesRealizadas
}

async function leerDetalleError(respuesta) {
  try {
    const texto = await respuesta.text()

    try {
      const json = JSON.parse(texto)

      return json.detail || json.title || texto
    } catch {
      return texto
    }
  } catch {
    return null
  }
}

export async function obtenerTokenDocta() {
  if (tokenCache && tokenCache.expiraEn > Date.now()) {
    return tokenCache.accessToken
  }

  const { clientId, clientSecret } = credencialesDocta()

  if (!clientId || !clientSecret) {
    throw new DoctaApiError(
      'Docta: missing VITE_DOCTA_CLIENT_ID / VITE_DOCTA_CLIENT_SECRET',
      { path: DOCTA_TOKEN_PATH },
    )
  }

  solicitudesRealizadas++

  const respuesta = await fetch(`${DOCTA_API_BASE_URL}${DOCTA_TOKEN_PATH}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
    }),
  })

  if (!respuesta.ok) {
    const detail = await leerDetalleError(respuesta)

    throw new DoctaApiError(
      `Docta: token request failed (HTTP ${respuesta.status})`,
      { status: respuesta.status, path: DOCTA_TOKEN_PATH, detail },
    )
  }

  const json = await respuesta.json()

  if (!json || !json.access_token) {
    throw new DoctaApiError('Docta: token response without access_token', {
      status: respuesta.status,
      path: DOCTA_TOKEN_PATH,
    })
  }

  const expiresInSeg = Number(json.expires_in) || 3600

  tokenCache = {
    accessToken: json.access_token,
    expiraEn: Date.now() + expiresInSeg * 1000 - MARGEN_EXPIRACION_MS,
  }

  return tokenCache.accessToken
}

/**
 * Builds a query string. Array values are repeated (`tickers=A&tickers=B`),
 * which is what Docta expects for multi-value params.
 */
export function construirQueryDocta(params = {}) {
  const query = new URLSearchParams()

  for (const [clave, valor] of Object.entries(params)) {
    if (valor === null || valor === undefined) continue

    if (Array.isArray(valor)) {
      for (const item of valor) query.append(clave, String(item))
    } else {
      query.append(clave, String(valor))
    }
  }

  const s = query.toString()

  return s ? `?${s}` : ''
}

/** Authenticated GET against the Docta API. Returns parsed JSON. */
export async function doctaGet(path, params = {}) {
  const token = await obtenerTokenDocta()

  const url = `${DOCTA_API_BASE_URL}${path}${construirQueryDocta(params)}`

  solicitudesRealizadas++

  const respuesta = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  })

  if (respuesta.status === 401) {
    // Token revoked or expired early: drop it so the next call re-authenticates.
    reiniciarTokenDocta()
  }

  if (!respuesta.ok) {
    const detail = await leerDetalleError(respuesta)

    throw new DoctaApiError(
      `Docta: GET ${path} failed (HTTP ${respuesta.status})`,
      { status: respuesta.status, path, detail },
    )
  }

  return respuesta.json()
}
