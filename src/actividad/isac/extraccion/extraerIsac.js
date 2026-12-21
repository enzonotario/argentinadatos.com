import {
  PAGINA_ISAC,
  PATRON_ISAC_XLS,
  URL_ISAC_XLS_FALLBACK,
  urlIsacXls,
} from '@/actividad/isac/catalogo.js'

const USER_AGENT =
  'Mozilla/5.0 (compatible; ArgentinaDatos/1.0; +https://argentinadatos.com)'

function absoluta(href, base) {
  try {
    const indiceFtp = String(href).search(/(?:^|\/)ftp\//i)
    if (indiceFtp >= 0) {
      const ruta = String(href).slice(indiceFtp).replace(/^\//, '')
      return new URL(ruta, 'https://www.indec.gob.ar/').href
    }
    return new URL(href, base).href
  } catch {
    return null
  }
}

function extraerHrefs(html, patron, base) {
  const encontrados = []
  const regex = /href=["']([^"']+)["']/gi
  let match
  while ((match = regex.exec(html))) {
    if (!patron.test(match[1])) continue
    const url = absoluta(match[1], base)
    if (url && !encontrados.includes(url)) encontrados.push(url)
  }
  return encontrados
}

async function descargarTexto(url, fetchImpl) {
  const respuesta = await fetchImpl(url, {
    headers: { 'User-Agent': USER_AGENT },
    redirect: 'follow',
  })
  if (!respuesta.ok) {
    throw new Error(`INDEC page ${respuesta.status} for ${url}`)
  }
  return respuesta.text()
}

function magiaValida(buffer) {
  if (buffer.length >= 4 && buffer[0] === 0x50 && buffer[1] === 0x4b)
    return true
  return (
    buffer.length >= 4 &&
    buffer[0] === 0xd0 &&
    buffer[1] === 0xcf &&
    buffer[2] === 0x11 &&
    buffer[3] === 0xe0
  )
}

async function descargarLibro(url, fetchImpl) {
  const respuesta = await fetchImpl(url, {
    headers: { 'User-Agent': USER_AGENT },
    redirect: 'follow',
  })
  if (!respuesta.ok) {
    throw new Error(`INDEC workbook ${respuesta.status} for ${url}`)
  }
  const tipo = String(respuesta.headers.get('content-type') || '')
  if (tipo.includes('text/html')) {
    throw new Error(`INDEC workbook returned HTML for ${url}`)
  }
  const buffer = Buffer.from(await respuesta.arrayBuffer())
  if (buffer.length < 1000) {
    throw new Error(`INDEC workbook is too small for ${url}`)
  }
  if (!magiaValida(buffer)) {
    throw new Error(`INDEC workbook has unexpected magic bytes for ${url}`)
  }
  return { url, buffer }
}

function masReciente(urls) {
  return urls
    .map(url => {
      const match = url.match(PATRON_ISAC_XLS)
      return { url, anio: match ? Number(match[1]) : 0 }
    })
    .sort((a, b) => a.anio - b.anio)
    .at(-1)
}

export async function descubrirUrlIsac({
  fetchImpl = fetch,
  ahora = new Date(),
} = {}) {
  try {
    const html = await descargarTexto(PAGINA_ISAC, fetchImpl)
    const elegido = masReciente(
      extraerHrefs(html, PATRON_ISAC_XLS, PAGINA_ISAC),
    )
    if (elegido?.url) return elegido.url
  } catch {
    // Fall through to the yearly filename if the HTML page is unavailable.
  }

  const anio = ahora.getUTCFullYear()
  for (const candidato of [anio, anio - 1, anio + 1]) {
    const url = urlIsacXls(candidato)
    try {
      const respuesta = await fetchImpl(url, {
        method: 'HEAD',
        headers: { 'User-Agent': USER_AGENT },
        redirect: 'follow',
      })
      const tipo = String(respuesta.headers.get('content-type') || '')
      if (respuesta.ok && !tipo.includes('text/html')) return url
    } catch {
      // Try the next yearly filename.
    }
  }

  return URL_ISAC_XLS_FALLBACK
}

export async function extraerLibroIsac({
  fetchImpl = fetch,
  ahora = new Date(),
} = {}) {
  const url = await descubrirUrlIsac({ fetchImpl, ahora })
  try {
    return await descargarLibro(url, fetchImpl)
  } catch (error) {
    if (url === URL_ISAC_XLS_FALLBACK) throw error
    return descargarLibro(URL_ISAC_XLS_FALLBACK, fetchImpl)
  }
}
