import {
  URL_APERTURAS_IPC,
  URL_DIVISIONES_IPC,
  URL_PONDERADORES_IPC,
} from '@/finanzas/indices/ipc/catalogo.js'
import {
  parsearImportanciaRegiones,
  parsearPonderacionesAperturas,
  parsearPonderadoresIpc,
} from '@/finanzas/indices/ipc/parseo/parsearPonderaciones.js'

const USER_AGENT =
  'Mozilla/5.0 (compatible; ArgentinaDatos/1.0; +https://argentinadatos.com)'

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
  return Buffer.from(await respuesta.arrayBuffer())
}

export async function extraerPonderacionesIpc({ fetchImpl = fetch } = {}) {
  const [ponderadores, aperturas, divisiones] = await Promise.all([
    descargarLibro(URL_PONDERADORES_IPC, fetchImpl),
    descargarLibro(URL_APERTURAS_IPC, fetchImpl),
    descargarLibro(URL_DIVISIONES_IPC, fetchImpl),
  ])

  return {
    porCodigo: parsearPonderadoresIpc(ponderadores),
    porDescripcion: parsearPonderacionesAperturas(aperturas),
    importancia: parsearImportanciaRegiones(divisiones),
  }
}
