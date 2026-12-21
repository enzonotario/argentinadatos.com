import { URL_CEPAL_VAB } from '@/actividad/provincias/catalogo.js'

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

export async function extraerLibroCepal({
  fetchImpl = fetch,
  url = URL_CEPAL_VAB,
} = {}) {
  const respuesta = await fetchImpl(url, {
    headers: { 'User-Agent': USER_AGENT },
    redirect: 'follow',
  })
  if (!respuesta.ok) {
    throw new Error(`CEPAL workbook ${respuesta.status} for ${url}`)
  }
  const tipo = String(respuesta.headers.get('content-type') || '')
  if (tipo.includes('text/html')) {
    throw new Error(`CEPAL workbook returned HTML for ${url}`)
  }
  const buffer = Buffer.from(await respuesta.arrayBuffer())
  if (buffer.length < 1000) {
    throw new Error(`CEPAL workbook is too small for ${url}`)
  }
  return { url, buffer }
}
