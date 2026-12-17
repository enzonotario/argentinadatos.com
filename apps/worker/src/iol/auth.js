import axios from 'axios'
import { getIolCredentials } from '../config.js'

const TOKEN_URL = 'https://api.iolinversiones.com/auth/token'

/**
 * Access token de IOL Inversiones.
 * El body va en JSON: la password puede traer *, +, = o @.
 */
export async function fetchIolAccessToken() {
  const { username, password } = getIolCredentials()

  try {
    const { data: body } = await axios.post(
      TOKEN_URL,
      {
        grant_type: 'password',
        username,
        password,
      },
      {
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        timeout: 30_000,
      },
    )

    if (body?.error) {
      throw new Error(iolErrorDetail(body.error) || 'IOL auth error')
    }

    const data = body?.data ?? body
    if (!data?.access_token) {
      throw new Error('IOL token response missing access_token')
    }

    return {
      accessToken: data.access_token,
      expiresIn: Number(data.expires_in) || 1200,
      refreshToken: data.refresh_token,
    }
  } catch (err) {
    if (isCleanIolError(err)) throw err
    throw cleanIolError(err, 'auth')
  }
}

function isCleanIolError(err) {
  return err instanceof Error && err.config == null && err.response == null
}

function iolErrorDetail(error) {
  if (!error) return null
  if (typeof error === 'string') return error
  return error.message || error.code || null
}

export function cleanIolError(err, label) {
  const detail =
    iolErrorDetail(err?.response?.data?.error) ||
    (typeof err?.response?.data?.message === 'string'
      ? err.response.data.message
      : null)
  const status = err?.response?.status
  const message = detail || 'request failed'
  return new Error(`IOL ${label}${status ? ` (${status})` : ''}: ${message}`)
}
