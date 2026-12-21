import { mkdir, open, readFile, stat, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import {
  ARCHIVO_SERIE_GINI,
  PAGINA_INGRESOS_EPH,
  PATRON_AGLO_INGRESOS,
  PATRON_INFORME_INGRESOS,
  PATRON_SERIE_INDIVIDUAL,
  PATRON_SERIE_PC_FLIAR,
  URL_BASE_CUADROS_EPH,
} from '@/eph/catalogo.js'
import { descargarAArchivo } from '@/shared/extraction/descargarArchivo.js'

const CACHE_DIR = 'tmp/eph-ingresos'
const USER_AGENT =
  'Mozilla/5.0 (compatible; ArgentinaDatos/1.0; +https://argentinadatos.com)'
const ZIPS_AGLO_CONOCIDOS = [
  'eph_ingresos_aglo_2t16.zip',
  'eph_ingresos_aglo_3t16.zip',
  'eph_ingresos_aglo_4t16.zip',
  'eph_ingresos_aglo_1t17.zip',
  'eph_ingresos_aglo_2t17.zip',
  'eph_ingresos_aglo_3t17.zip',
]

function claveTrimestre(trimestre, anio) {
  const anioFull = Number(anio) < 100 ? 2000 + Number(anio) : Number(anio)
  return anioFull * 10 + Number(trimestre)
}

function claveMes(mes, anio) {
  const anioFull = Number(anio) < 100 ? 2000 + Number(anio) : Number(anio)
  return anioFull * 100 + Number(mes)
}

export function elegirArchivoMasReciente(texto, patron, clave) {
  const hallados = [...String(texto || '').matchAll(new RegExp(patron, 'gi'))]
  if (!hallados.length) return null

  let mejor = null
  for (const match of hallados) {
    const actual = { archivo: match[0], clave: clave(match) }
    if (!mejor || actual.clave > mejor.clave) mejor = actual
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

async function existeLibro(url, destino) {
  if (await cacheValido(destino)) return true
  try {
    await descargarAArchivo(url, destino)
    return await cacheValido(destino)
  } catch {
    return false
  }
}

async function descubrirPorSondeoTrimestre(prefijo, cacheDir, ahora) {
  const anioActual = ahora.getUTCFullYear()
  for (let anio = anioActual; anio >= anioActual - 2; anio--) {
    const yy = String(anio).slice(-2)
    for (const trimestre of [4, 3, 2, 1]) {
      const archivo = `${prefijo}_${trimestre}t${yy}.xls`
      const url = `${URL_BASE_CUADROS_EPH}/${archivo}`
      if (await existeLibro(url, join(cacheDir, `probe-${archivo}`))) {
        return { archivo, url }
      }
    }
  }
  throw new Error(`Could not discover INDEC workbook ${prefijo}`)
}

async function descubrirPorSondeoInforme(cacheDir, ahora) {
  const anioActual = ahora.getUTCFullYear()
  for (let anio = anioActual; anio >= anioActual - 2; anio--) {
    const yy = String(anio).slice(-2)
    for (const mes of [12, 10, 9, 7, 6, 4, 3, 1]) {
      const mm = String(mes).padStart(2, '0')
      const archivo = `cuadros_informe_ingresos_${mm}_${yy}.xls`
      const url = `${URL_BASE_CUADROS_EPH}/${archivo}`
      if (await existeLibro(url, join(cacheDir, `probe-${archivo}`))) {
        return { archivo, url }
      }
    }
  }
  throw new Error('Could not discover INDEC income report workbook')
}

async function descubrirArchivo({ html, patron, clave, fallback }) {
  const elegido = elegirArchivoMasReciente(html, patron, clave)
  if (elegido) {
    return {
      archivo: elegido.archivo,
      url: `${URL_BASE_CUADROS_EPH}/${elegido.archivo}`,
    }
  }
  return fallback()
}

async function bajar(descubierto, cacheDir) {
  const destino = join(cacheDir, descubierto.archivo)
  await descargarConReintento(descubierto.url, destino)
  return {
    ...descubierto,
    buffer: await readFile(destino),
  }
}

export async function extraerLibrosIngresos({
  fetchImpl = fetch,
  ahora = new Date(),
  cacheDir = CACHE_DIR,
} = {}) {
  await mkdir(cacheDir, { recursive: true })

  let html = ''
  try {
    html = await leerHtml(PAGINA_INGRESOS_EPH, fetchImpl)
  } catch {
    html = ''
  }

  const perCapita = await bajar(
    await descubrirArchivo({
      html,
      patron: PATRON_SERIE_PC_FLIAR,
      clave: match => claveTrimestre(match[1], match[2]),
      fallback: () =>
        descubrirPorSondeoTrimestre('pob_ingreso_pc_fliar', cacheDir, ahora),
    }),
    cacheDir,
  )
  const individual = await bajar(
    await descubrirArchivo({
      html,
      patron: PATRON_SERIE_INDIVIDUAL,
      clave: match => claveTrimestre(match[1], match[2]),
      fallback: () =>
        descubrirPorSondeoTrimestre('pob_ingreso_individual', cacheDir, ahora),
    }),
    cacheDir,
  )
  const gini = await bajar(
    {
      archivo: ARCHIVO_SERIE_GINI,
      url: `${URL_BASE_CUADROS_EPH}/${ARCHIVO_SERIE_GINI}`,
    },
    cacheDir,
  )
  const informe = await bajar(
    await descubrirArchivo({
      html,
      patron: PATRON_INFORME_INGRESOS,
      clave: match => claveMes(match[1], match[2]),
      fallback: () => descubrirPorSondeoInforme(cacheDir, ahora),
    }),
    cacheDir,
  )

  const hallados = [
    ...String(html || '').matchAll(new RegExp(PATRON_AGLO_INGRESOS, 'gi')),
  ].map(match => match[0])
  const archivosZip = [
    ...new Set(hallados.length ? hallados : ZIPS_AGLO_CONOCIDOS),
  ]
  const zips = []
  for (const archivo of archivosZip) {
    zips.push(
      await bajar(
        {
          archivo,
          url: `${URL_BASE_CUADROS_EPH}/${archivo}`,
        },
        cacheDir,
      ),
    )
  }

  return { perCapita, individual, gini, informe, zips }
}
