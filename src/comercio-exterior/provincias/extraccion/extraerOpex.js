import {
  PAGINA_OPEX,
  PAGINA_OPEX_ALT,
  PATRON_OPEX_ANEXO,
  PATRON_OPEX_PRODUCTOS,
  PATRON_OPEX_PROVINCIAS,
  PATRON_OPEX_RUBROS,
  URL_OPEX_ANEXO_FALLBACK,
  URL_OPEX_PRODUCTOS_FALLBACK,
  URL_OPEX_PROVINCIAS_FALLBACK,
  URL_OPEX_RUBROS_FALLBACK,
} from '@/comercio-exterior/provincias/catalogo.js'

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

function extraerHref(html, patron, base) {
  const encontrados = []
  const regex = /href=["']([^"']+)["']/gi
  let match
  while ((match = regex.exec(html))) {
    if (!patron.test(match[1])) continue
    const url = absoluta(match[1], base)
    if (url) encontrados.push(url)
  }
  return encontrados.at(-1) || null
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
  return { url, buffer }
}

export async function descubrirUrlsOpex({ fetchImpl = fetch } = {}) {
  let html = ''
  let base = PAGINA_OPEX
  try {
    html = await descargarTexto(PAGINA_OPEX, fetchImpl)
  } catch {
    html = await descargarTexto(PAGINA_OPEX_ALT, fetchImpl)
    base = PAGINA_OPEX_ALT
  }

  return {
    provincias:
      extraerHref(html, PATRON_OPEX_PROVINCIAS, base) ||
      URL_OPEX_PROVINCIAS_FALLBACK,
    rubros:
      extraerHref(html, PATRON_OPEX_RUBROS, base) || URL_OPEX_RUBROS_FALLBACK,
    productos:
      extraerHref(html, PATRON_OPEX_PRODUCTOS, base) ||
      URL_OPEX_PRODUCTOS_FALLBACK,
    anexo:
      extraerHref(html, PATRON_OPEX_ANEXO, base) || URL_OPEX_ANEXO_FALLBACK,
    pagina: base,
  }
}

export async function extraerLibrosOpex({ fetchImpl = fetch } = {}) {
  const urls = await descubrirUrlsOpex({ fetchImpl })
  const [provincias, rubros, productos, anexo] = await Promise.all([
    descargarLibro(urls.provincias, fetchImpl),
    descargarLibro(urls.rubros, fetchImpl),
    descargarLibro(urls.productos, fetchImpl),
    descargarLibro(urls.anexo, fetchImpl),
  ])
  return { urls, provincias, rubros, productos, anexo }
}
