import { createWriteStream } from 'node:fs'
import { mkdir, stat } from 'node:fs/promises'
import { dirname } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { Readable } from 'node:stream'
import { fechaHttpAIso } from '@/shared/extraction/descargarArchivo.js'

export const USER_AGENT_NAVEGADOR =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

export async function fetchConReintento(url, opciones = {}, intentos = 4) {
  const { timeoutMs = 120000, ...fetchOpciones } = opciones
  let ultimoError = null

  for (let intento = 0; intento < intentos; intento++) {
    try {
      const respuesta = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT_NAVEGADOR },
        redirect: 'follow',
        signal: AbortSignal.timeout(timeoutMs),
        ...fetchOpciones,
      })
      return respuesta
    } catch (error) {
      ultimoError = error
      await new Promise(resolve => setTimeout(resolve, 1200 * (intento + 1)))
    }
  }

  throw ultimoError
}

export async function existeRecurso(url) {
  try {
    const respuesta = await fetchConReintento(
      url,
      { method: 'HEAD', timeoutMs: 15000 },
      2,
    )
    if (respuesta.ok) {
      return {
        ok: true,
        lastModified: respuesta.headers.get('last-modified'),
        contentLength: Number.parseInt(
          respuesta.headers.get('content-length') || '',
          10,
        ),
      }
    }
    if (respuesta.status === 404) return { ok: false, status: 404 }
  } catch {
    // Some hosts reject HEAD; fall through to a ranged GET.
  }

  const respuesta = await fetchConReintento(
    url,
    {
      headers: { Range: 'bytes=0-0', 'User-Agent': USER_AGENT_NAVEGADOR },
      timeoutMs: 15000,
    },
    2,
  )
  if (respuesta.status === 404) return { ok: false, status: 404 }
  if (!respuesta.ok && respuesta.status !== 206) {
    throw new Error(`Probe failed ${respuesta.status} for ${url}`)
  }
  return {
    ok: true,
    lastModified: respuesta.headers.get('last-modified'),
    contentLength: null,
  }
}

async function archivoCacheValido(destino, contentLength) {
  try {
    const info = await stat(destino)
    if (!info.size) return false
    if (Number.isFinite(contentLength) && contentLength > 0) {
      return info.size === contentLength
    }
    return true
  } catch {
    return false
  }
}

export async function descargarConCache(url, destino) {
  await mkdir(dirname(destino), { recursive: true })

  let metadatos = { lastModified: null, contentLength: null }
  try {
    const probe = await existeRecurso(url)
    if (!probe.ok) {
      const error = new Error(`Download missing ${probe.status} for ${url}`)
      error.status = probe.status
      throw error
    }
    metadatos = probe
  } catch (error) {
    if (error.status === 404) throw error
    if (await archivoCacheValido(destino, null)) {
      return {
        destino,
        lastModified: null,
        actualizado: null,
        cache: true,
      }
    }
  }

  if (await archivoCacheValido(destino, metadatos.contentLength)) {
    return {
      destino,
      lastModified: metadatos.lastModified,
      actualizado: fechaHttpAIso(metadatos.lastModified),
      cache: true,
    }
  }

  try {
    const respuesta = await fetchConReintento(url)
    if (!respuesta.ok) {
      throw new Error(`Download failed ${respuesta.status} for ${url}`)
    }
    if (!respuesta.body) {
      throw new Error(`Empty download body for ${url}`)
    }

    await pipeline(Readable.fromWeb(respuesta.body), createWriteStream(destino))

    const lastModified =
      respuesta.headers.get('last-modified') || metadatos.lastModified

    return {
      destino,
      lastModified,
      actualizado: fechaHttpAIso(lastModified),
      cache: false,
    }
  } catch (error) {
    if (await archivoCacheValido(destino, null)) {
      return {
        destino,
        lastModified: metadatos.lastModified,
        actualizado: fechaHttpAIso(metadatos.lastModified),
        cache: true,
      }
    }
    throw error
  }
}
