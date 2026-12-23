import {
  INTENTOS,
  TIMEOUT_MS,
  URL_ESTACIONES,
  URL_ESTADO_TIEMPO,
  URL_PRONOSTICO,
  URL_REGTEMP,
  USER_AGENT,
} from '@/clima/smn/catalogo.js'
import { extraerZip } from '@/turismo/parseo/zip.js'

function esperaBackoff(intento) {
  return 500 * 2 ** intento
}

/**
 * @param {string} url
 * @param {{ fetchImpl?: typeof fetch, intentos?: number, timeoutMs?: number, recurso: string }} opciones
 */
export async function descargarZipSmn(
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
          Accept: 'application/zip,application/octet-stream,*/*',
          'User-Agent': USER_AGENT,
        },
        signal: controller.signal,
        redirect: 'follow',
      })

      if (respuesta.status === 429 || respuesta.status >= 500) {
        ultimoError = new Error(`SMN ${recurso}: HTTP ${respuesta.status}`)
        await new Promise(r => setTimeout(r, esperaBackoff(intento)))
        continue
      }

      if (!respuesta.ok) {
        throw new Error(`SMN ${recurso}: HTTP ${respuesta.status}`)
      }

      const buffer = Buffer.from(await respuesta.arrayBuffer())
      if (buffer.length < 22 || buffer[0] !== 0x50 || buffer[1] !== 0x4b) {
        throw new Error(`SMN ${recurso}: la respuesta no es un ZIP`)
      }
      return buffer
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

  throw ultimoError || new Error(`SMN ${recurso}: fallo desconocido`)
}

/**
 * Open an SMN ZIP and return the first text payload.
 * Reuses the in-repo ZIP reader (stored + deflate) instead of adding a
 * dependency; SMN archives are small single-file deflate ZIPs.
 * @param {Buffer} zip
 * @param {string} recurso
 */
export function extraerTextoZip(zip, recurso) {
  const archivos = extraerZip(zip)
  const txt = archivos.find(item => /\.txt$/i.test(item.nombre)) || archivos[0]
  if (!txt?.buffer?.length) {
    throw new Error(`SMN ${recurso}: el ZIP no trajo un archivo de texto`)
  }
  return txt.buffer
}

async function extraerDato(url, recurso, fetchImpl) {
  const zip = await descargarZipSmn(url, { fetchImpl, recurso })
  return extraerTextoZip(zip, recurso)
}

export async function extraerEstadoTiempo({ fetchImpl = fetch } = {}) {
  return extraerDato(URL_ESTADO_TIEMPO, 'estado del tiempo', fetchImpl)
}

export async function extraerPronostico({ fetchImpl = fetch } = {}) {
  return extraerDato(URL_PRONOSTICO, 'pronóstico 5 días', fetchImpl)
}

export async function extraerEstaciones({ fetchImpl = fetch } = {}) {
  return extraerDato(URL_ESTACIONES, 'estaciones', fetchImpl)
}

export async function extraerRegtemp({ fetchImpl = fetch } = {}) {
  return extraerDato(URL_REGTEMP, 'registro de temperaturas', fetchImpl)
}
