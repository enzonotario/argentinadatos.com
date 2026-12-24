import {
  GAPI_KEY_FALLBACK,
  INTENTOS,
  PAGINA_RIGI,
  SHEET_DATASET_FALLBACK,
  SHEET_EVALUACION_FALLBACK,
  SPREADSHEET_ID_FALLBACK,
  TIMEOUT_MS,
  URL_PONCHO_FALLBACK,
  USER_AGENT,
} from '@/rigi/catalogo.js'

function esperaBackoff(intento) {
  return 500 * 2 ** intento
}

/**
 * @param {string} html
 * @returns {{ spreadsheetId: string|null, sheetName: string|null, sheetNameValues: string|null }}
 */
export function extraerMdConf(html) {
  const texto = String(html || '')
  const inicio = texto.search(/const\s+mdConf\s*=/)
  const ventana = inicio >= 0 ? texto.slice(inicio, inicio + 2500) : ''

  const leer = campo => {
    const match = ventana.match(new RegExp(`${campo}\\s*:\\s*["']([^"']+)["']`))
    return match ? match[1] : null
  }

  return {
    spreadsheetId: leer('gapiKey'),
    sheetName: leer('sheetName'),
    sheetNameValues: leer('sheetNameValues'),
  }
}

/**
 * @param {string} html
 * @param {string} [base]
 * @returns {string}
 */
export function extraerUrlPoncho(html, base = PAGINA_RIGI) {
  const match = String(html || '').match(
    /<script[^>]+src=["']([^"']*poncho\.min\.js[^"']*)["']/i,
  )
  if (!match) return URL_PONCHO_FALLBACK
  try {
    return new URL(match[1], base).href
  } catch {
    return URL_PONCHO_FALLBACK
  }
}

/**
 * @param {string} js
 * @returns {string|null}
 */
export function extraerGapiKey(js) {
  const match = String(js || '').match(/gapi_key\s*:\s*["'](AIza[^"']+)["']/)
  return match ? match[1] : null
}

/**
 * @param {string} url
 * @param {{ fetchImpl?: typeof fetch, intentos?: number, timeoutMs?: number, recurso: string, accept?: string }} opciones
 */
async function descargarTexto(
  url,
  {
    fetchImpl = fetch,
    intentos = INTENTOS,
    timeoutMs = TIMEOUT_MS,
    recurso,
    accept = '*/*',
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
          Accept: accept,
          'User-Agent': USER_AGENT,
        },
        signal: controller.signal,
        redirect: 'follow',
      })

      if (respuesta.status === 429 || respuesta.status >= 500) {
        ultimoError = new Error(`RIGI ${recurso}: HTTP ${respuesta.status}`)
        await new Promise(r => setTimeout(r, esperaBackoff(intento)))
        continue
      }

      if (!respuesta.ok) {
        throw new Error(`RIGI ${recurso}: HTTP ${respuesta.status}`)
      }

      return await respuesta.text()
    } catch (error) {
      const abortado =
        error?.name === 'AbortError' ||
        /aborted|timeout|ETIMEDOUT|ECONNRESET|ENOTFOUND|fetch failed/i.test(
          String(error?.message || error),
        )
      const reintentable =
        abortado || /HTTP (429|5\d\d)/.test(String(error?.message))

      ultimoError = error instanceof Error ? error : new Error(String(error))

      if (!reintentable || intento === intentos - 1) {
        throw ultimoError
      }

      await new Promise(r => setTimeout(r, esperaBackoff(intento)))
    } finally {
      clearTimeout(timer)
    }
  }

  throw ultimoError || new Error(`RIGI ${recurso}: fallo desconocido`)
}

/**
 * @param {string} spreadsheetId
 * @param {string} sheet
 * @param {string} key
 * @param {{ fetchImpl?: typeof fetch }} opciones
 */
export async function extraerHoja(
  spreadsheetId,
  sheet,
  key,
  { fetchImpl = fetch } = {},
) {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(sheet)}?key=${key}`
  const texto = await descargarTexto(url, {
    fetchImpl,
    recurso: `hoja ${sheet}`,
    accept: 'application/json',
  })

  let payload
  try {
    payload = JSON.parse(texto)
  } catch {
    throw new Error(`RIGI hoja ${sheet}: la respuesta no es JSON`)
  }

  if (!Array.isArray(payload?.values) || payload.values.length < 3) {
    throw new Error(`RIGI hoja ${sheet}: no trajo filas de datos`)
  }

  return payload.values
}

/**
 * @param {{ fetchImpl?: typeof fetch }} [opciones]
 */
export default async function extraerRigi({ fetchImpl = fetch } = {}) {
  let html = ''
  try {
    html = await descargarTexto(PAGINA_RIGI, {
      fetchImpl,
      recurso: 'página RIGI',
      accept: 'text/html,application/xhtml+xml',
    })
  } catch (error) {
    console.log(
      'RIGI: no se pudo leer la página oficial; se usan identificadores de respaldo',
      error?.message || error,
    )
  }

  const mdConf = extraerMdConf(html)
  if (!mdConf.spreadsheetId || !mdConf.sheetName || !mdConf.sheetNameValues) {
    console.log(
      'RIGI: no se detectó mdConf completo; se usan spreadsheet id y hojas de respaldo',
    )
  }

  const spreadsheetId = mdConf.spreadsheetId || SPREADSHEET_ID_FALLBACK
  const sheetName = mdConf.sheetName || SHEET_DATASET_FALLBACK
  const sheetNameValues = mdConf.sheetNameValues || SHEET_EVALUACION_FALLBACK

  const ponchoUrl = extraerUrlPoncho(html, PAGINA_RIGI)
  let gapiKey = null
  try {
    const js = await descargarTexto(ponchoUrl, {
      fetchImpl,
      recurso: 'poncho.min.js',
      accept: 'application/javascript,text/javascript,*/*',
    })
    gapiKey = extraerGapiKey(js)
  } catch (error) {
    console.log(
      'RIGI: no se pudo leer poncho.min.js; se usa la clave de respaldo',
      error?.message || error,
    )
  }

  if (!gapiKey) {
    console.log('RIGI: no se detectó gapi_key; se usa la clave de respaldo')
    gapiKey = GAPI_KEY_FALLBACK
  }

  const dataset = await extraerHoja(spreadsheetId, sheetName, gapiKey, {
    fetchImpl,
  })
  const evaluacion = await extraerHoja(
    spreadsheetId,
    sheetNameValues,
    gapiKey,
    { fetchImpl },
  )

  return {
    dataset,
    evaluacion,
    spreadsheetId,
    sheetName,
    sheetNameValues,
  }
}
