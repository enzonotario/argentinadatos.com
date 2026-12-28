import { mkdir, open, readFile, stat, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import {
  PAGINA_MERCADO_EPH,
  PAGINA_POBREZA_EPH,
  PATRON_CUADRO_MERCADO,
  PATRON_CUADRO_PERFIL,
  PATRON_CUADRO_POBREZA,
  URL_BASE_CUADROS_EPH,
} from '@/eph/catalogo.js'
import { descargarAArchivo } from '@/shared/extraction/descargarArchivo.js'

const CACHE_DIR = 'tmp/eph-cuadros'
const USER_AGENT =
  'Mozilla/5.0 (compatible; ArgentinaDatos/1.0; +https://argentinadatos.com)'

function clavePublicacion(mes, anio) {
  return Number(anio) * 100 + Number(mes)
}

export function elegirCuadroMasReciente(texto, patron) {
  const hallados = [...String(texto || '').matchAll(new RegExp(patron, 'gi'))]
  if (!hallados.length) return null

  let mejor = null
  for (const match of hallados) {
    const archivo = match[0]
    const clave = clavePublicacion(match[1], match[2])
    if (!mejor || clave > mejor.clave) {
      mejor = { archivo, clave }
    }
  }
  return mejor
}

async function leerHtml(url, fetchImpl) {
  const respuesta = await fetchImpl(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' },
    redirect: 'follow',
  })
  if (!respuesta.ok) {
    throw new Error(`INDEC page ${respuesta.status} for ${url}`)
  }
  return respuesta.text()
}

async function existeCuadro(url, fetchImpl) {
  const respuesta = await fetchImpl(url, {
    method: 'HEAD',
    headers: { 'User-Agent': USER_AGENT },
    redirect: 'follow',
  })
  if (!respuesta.ok) return false
  const tipo = String(respuesta.headers.get('content-type') || '')
  return !tipo.includes('text/html')
}

const MESES_SONDEO = [12, 9, 6, 4, 3, 2]

async function descubrirPorSondeo(
  prefijo,
  fetchImpl,
  ahora = new Date(),
  urlBase = URL_BASE_CUADROS_EPH,
  meses = MESES_SONDEO,
) {
  const anioActual = ahora.getUTCFullYear()
  for (let anio = anioActual; anio >= anioActual - 2; anio--) {
    const yy = String(anio).slice(-2)
    for (const mes of meses) {
      const mm = String(mes).padStart(2, '0')
      const archivo = `${prefijo}_${mm}_${yy}.xls`
      const url = `${urlBase}/${archivo}`
      if (await existeCuadro(url, fetchImpl)) {
        return { archivo, url }
      }
    }
  }
  throw new Error(`Could not discover INDEC workbook ${prefijo}`)
}

export async function descubrirCuadroEph({
  pagina,
  patron,
  prefijo,
  fetchImpl = fetch,
  ahora = new Date(),
  urlBase = URL_BASE_CUADROS_EPH,
  meses = MESES_SONDEO,
} = {}) {
  try {
    const html = await leerHtml(pagina, fetchImpl)
    const elegido = elegirCuadroMasReciente(html, patron)
    if (elegido) {
      return {
        archivo: elegido.archivo,
        url: `${urlBase}/${elegido.archivo}`,
      }
    }
  } catch {
    // Fall through to filename probing when the theme page is unavailable.
  }
  return descubrirPorSondeo(prefijo, fetchImpl, ahora, urlBase, meses)
}

async function cacheValido(destino) {
  try {
    const info = await stat(destino)
    if (info.size <= 1000) return false
    const archivo = await open(destino, 'r')
    try {
      const encabezado = Buffer.alloc(8)
      await archivo.read(encabezado, 0, 8, 0)
      const ole =
        encabezado[0] === 0xd0 &&
        encabezado[1] === 0xcf &&
        encabezado[2] === 0x11 &&
        encabezado[3] === 0xe0
      const zip = encabezado[0] === 0x50 && encabezado[1] === 0x4b
      return ole || zip
    } finally {
      await archivo.close()
    }
  } catch {
    return false
  }
}

async function descargarConReintento(url, destino, intentos = 4) {
  if (await cacheValido(destino)) return
  try {
    await unlink(destino)
  } catch {
    // Cache miss: download the official workbook.
  }

  let ultimoError = null
  for (let intento = 0; intento < intentos; intento++) {
    try {
      await descargarAArchivo(url, destino)
      if (await cacheValido(destino)) return
      throw new Error(`Downloaded file is not a workbook: ${url}`)
    } catch (error) {
      ultimoError = error
      await new Promise(resolve => setTimeout(resolve, 800 * (intento + 1)))
    }
  }
  throw ultimoError
}

export async function extraerCuadro({
  pagina,
  patron,
  prefijo,
  fetchImpl,
  ahora,
  cacheDir = CACHE_DIR,
  urlBase,
  meses,
}) {
  await mkdir(cacheDir, { recursive: true })
  const descubierto = await descubrirCuadroEph({
    pagina,
    patron,
    prefijo,
    fetchImpl,
    ahora,
    urlBase,
    meses,
  })
  const destino = join(cacheDir, descubierto.archivo)
  await descargarConReintento(descubierto.url, destino)
  return {
    ...descubierto,
    buffer: await readFile(destino),
  }
}

export async function extraerCuadroPobreza({
  fetchImpl = fetch,
  ahora = new Date(),
  cacheDir = CACHE_DIR,
} = {}) {
  return extraerCuadro({
    pagina: PAGINA_POBREZA_EPH,
    patron: PATRON_CUADRO_POBREZA,
    prefijo: 'cuadros_informe_pobreza',
    fetchImpl,
    ahora,
    cacheDir,
  })
}

export async function extraerCuadroMercado({
  fetchImpl = fetch,
  ahora = new Date(),
  cacheDir = CACHE_DIR,
} = {}) {
  return extraerCuadro({
    pagina: PAGINA_MERCADO_EPH,
    patron: PATRON_CUADRO_MERCADO,
    prefijo: 'cuadros_eph_informe',
    fetchImpl,
    ahora,
    cacheDir,
  })
}

export async function extraerCuadroPerfil({
  fetchImpl = fetch,
  ahora = new Date(),
  cacheDir = CACHE_DIR,
} = {}) {
  return extraerCuadro({
    pagina: PAGINA_MERCADO_EPH,
    patron: PATRON_CUADRO_PERFIL,
    prefijo: 'cuadros_tasas_indicadores_eph',
    fetchImpl,
    ahora,
    cacheDir,
  })
}
