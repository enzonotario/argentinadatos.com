import {
  PAGINA_SECTOR_EXTERNO,
  PATRON_CIN,
  ROMANOS_TRIMESTRE,
  URL_CIN_FALLBACK,
} from '@/sector-externo/catalogo.js'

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

export function ordenCin(url) {
  const match = String(url).match(PATRON_CIN)
  if (!match) return 0
  const trimestre = ROMANOS_TRIMESTRE[match[1].toUpperCase()] || 0
  const anio = Number(match[2])
  return anio * 10 + trimestre
}

function extraerCinMasReciente(html, base) {
  const urls = extraerHrefs(html, PATRON_CIN, base)
  if (!urls.length) return null
  return urls.sort((a, b) => ordenCin(a) - ordenCin(b)).at(-1)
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

export async function descubrirUrlsSectorExterno({ fetchImpl = fetch } = {}) {
  const html = await descargarTexto(PAGINA_SECTOR_EXTERNO, fetchImpl)
  const cin = extraerCinMasReciente(html, PAGINA_SECTOR_EXTERNO)
  return {
    cin: cin || URL_CIN_FALLBACK,
    pagina: PAGINA_SECTOR_EXTERNO,
  }
}

export async function extraerLibroSectorExterno({ fetchImpl = fetch } = {}) {
  const urls = await descubrirUrlsSectorExterno({ fetchImpl })
  const cin = await descargarLibro(urls.cin, fetchImpl)
  return { urls, cin }
}
