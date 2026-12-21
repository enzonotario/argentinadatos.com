import { URL_BASE_INDEC } from '@/eph/catalogo.js'
import {
  extraerTablaIndec,
  leerClaveIndec,
} from '@/eph/extraccion/extraerEph.js'
import {
  CUADRO_EMAE_SECTORES_XLS,
  CUADRO_EMAE_XLS,
  ORDEN_EMAE_GENERAL,
  ORDEN_EMAE_SECTORES,
  PAGINA_EMAE,
  SELECT_EMAE_GENERAL,
  SELECT_EMAE_SECTORES,
  TABLA_EMAE_GENERAL,
  TABLA_EMAE_SECTORES,
} from '@/actividad/emae/catalogo.js'
import {
  parsearLibroEmaeGeneral,
  parsearLibroEmaeSectores,
} from '@/actividad/emae/parseo/parsearEmae.js'

export { leerClaveIndec, URL_BASE_INDEC }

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

async function descubrirUrlsEmae(fetchImpl) {
  const urls = {
    general: CUADRO_EMAE_XLS,
    sectores: CUADRO_EMAE_SECTORES_XLS,
  }
  try {
    const respuesta = await fetchImpl(PAGINA_EMAE, {
      headers: { 'User-Agent': USER_AGENT },
      redirect: 'follow',
    })
    if (!respuesta.ok) return urls
    const html = await respuesta.text()
    const general = extraerHrefs(
      html,
      /sh_emae_mensual_base2004\.xls/i,
      PAGINA_EMAE,
    )
    const sectores = extraerHrefs(
      html,
      /sh_emae_actividad_base2004\.xls/i,
      PAGINA_EMAE,
    )
    if (general[0]) urls.general = general[0]
    if (sectores[0]) urls.sectores = sectores[0]
  } catch {
    // Keep the known spreadsheet URLs if the HTML page is unavailable.
  }
  return urls
}

export async function extraerLibrosEmae({ fetchImpl = fetch } = {}) {
  const urls = await descubrirUrlsEmae(fetchImpl)
  const resultado = {
    general: null,
    sectores: null,
    urls,
    errores: [],
  }

  try {
    const libro = await descargarLibro(urls.general, fetchImpl)
    resultado.general = parsearLibroEmaeGeneral(libro.buffer)
  } catch (error) {
    resultado.errores.push(error.message)
  }

  try {
    const libro = await descargarLibro(urls.sectores, fetchImpl)
    resultado.sectores = parsearLibroEmaeSectores(libro.buffer).sectores
  } catch (error) {
    resultado.errores.push(error.message)
  }

  return resultado
}

export async function extraerEmaeGeneral({
  token,
  fetchImpl = fetch,
  pageSize,
} = {}) {
  return extraerTablaIndec(TABLA_EMAE_GENERAL, {
    token,
    fetchImpl,
    pageSize,
    order: ORDEN_EMAE_GENERAL,
    select: SELECT_EMAE_GENERAL,
  })
}

export async function extraerEmaeSectores({
  token,
  fetchImpl = fetch,
  pageSize,
} = {}) {
  return extraerTablaIndec(TABLA_EMAE_SECTORES, {
    token,
    fetchImpl,
    pageSize,
    order: ORDEN_EMAE_SECTORES,
    select: SELECT_EMAE_SECTORES,
  })
}

export async function extraerTablasEmae({
  env = process.env,
  fetchImpl = fetch,
} = {}) {
  const token = leerClaveIndec(env)
  if (!token) {
    return { omitido: true, general: [], sectores: [] }
  }

  const [general, sectores] = await Promise.all([
    extraerEmaeGeneral({ token, fetchImpl }),
    extraerEmaeSectores({ token, fetchImpl }),
  ])

  return { omitido: false, general, sectores }
}
