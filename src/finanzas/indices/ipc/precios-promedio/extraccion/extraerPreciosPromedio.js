import { URL_PRECIOS_PROMEDIO_IPC } from '@/finanzas/indices/ipc/precios-promedio/catalogo.js'

const USER_AGENT =
  'Mozilla/5.0 (compatible; ArgentinaDatos/1.0; +https://argentinadatos.com)'

export async function extraerLibroPreciosPromedio({
  fetchImpl = fetch,
  url = URL_PRECIOS_PROMEDIO_IPC,
} = {}) {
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
