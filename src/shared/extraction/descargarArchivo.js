import { createWriteStream } from 'node:fs'
import { mkdir, mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { Readable } from 'node:stream'

const USER_AGENT =
  'Mozilla/5.0 (compatible; ArgentinaDatos/1.0; +https://argentinadatos.com)'

export async function crearDirectorioTemporal(prefijo) {
  return mkdtemp(join(tmpdir(), prefijo))
}

export async function obtenerMetadatosRemotos(url) {
  const respuesta = await fetch(url, {
    method: 'HEAD',
    headers: { 'User-Agent': USER_AGENT },
    redirect: 'follow',
  })

  if (!respuesta.ok) {
    return {
      ok: false,
      status: respuesta.status,
      lastModified: null,
      etag: null,
    }
  }

  return {
    ok: true,
    status: respuesta.status,
    lastModified: respuesta.headers.get('last-modified'),
    etag: respuesta.headers.get('etag'),
  }
}

export async function descargarAArchivo(url, destino) {
  await mkdir(join(destino, '..'), { recursive: true })

  const respuesta = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT },
    redirect: 'follow',
  })

  if (!respuesta.ok) {
    throw new Error(`Download failed ${respuesta.status} for ${url}`)
  }

  if (!respuesta.body) {
    throw new Error(`Empty download body for ${url}`)
  }

  await pipeline(Readable.fromWeb(respuesta.body), createWriteStream(destino))

  return {
    destino,
    lastModified: respuesta.headers.get('last-modified'),
    etag: respuesta.headers.get('etag'),
  }
}

export function fechaHttpAIso(valor) {
  if (!valor) return null
  const fecha = new Date(valor)
  if (Number.isNaN(fecha.getTime())) return null
  return fecha.toISOString().slice(0, 10)
}
