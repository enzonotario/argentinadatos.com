import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { TABLA_MERCADO, TABLA_POBREZA, URL_BASE_INDEC } from '@/eph/catalogo.js'

const TAMANO_PAGINA = 1000

function leerClaveDesdeArchivo(ruta) {
  try {
    return readFileSync(ruta, 'utf8').trim()
  } catch {
    return ''
  }
}

function leerClaveDesdeDotEnv() {
  try {
    const texto = readFileSync('.env', 'utf8')
    for (const linea of texto.split('\n')) {
      const match = linea.match(/^INDEC_API_KEY=(.*)$/)
      if (match) return match[1].trim().replace(/^['"]|['"]$/g, '')
    }
  } catch {
    // Local .env is optional when the process already has the variable.
  }
  return ''
}

export function leerClaveIndec(env = process.env) {
  const clave = env?.INDEC_API_KEY
  if (typeof clave === 'string' && clave.trim()) return clave.trim()
  if (env === process.env) {
    return (
      leerClaveDesdeDotEnv() ||
      leerClaveDesdeArchivo(
        join(homedir(), '.config/argentinadatos/indec_api_key'),
      )
    )
  }
  return ''
}

export function urlTablaIndec(
  tabla,
  offset,
  limite,
  { order = 'area_geografica_nom,periodo', filtros = {}, select } = {},
) {
  const params = new URLSearchParams({
    order,
    limit: String(limite),
    offset: String(offset),
    ...filtros,
  })
  if (select) params.set('select', select)
  return `${URL_BASE_INDEC}/${tabla}?${params}`
}

async function pedirPagina(url, token, fetchImpl) {
  const respuesta = await fetchImpl(url, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      Prefer: 'count=exact',
    },
  })

  if (!respuesta.ok && respuesta.status !== 206) {
    throw new Error(`INDEC API ${respuesta.status} for ${url.split('?')[0]}`)
  }

  const datos = await respuesta.json()
  if (!Array.isArray(datos)) {
    throw new Error(
      `INDEC API returned a non-array payload for ${url.split('?')[0]}`,
    )
  }
  return datos
}

export async function extraerTablaIndec(
  tabla,
  {
    token,
    fetchImpl = fetch,
    pageSize = TAMANO_PAGINA,
    order,
    filtros,
    select,
  } = {},
) {
  if (!token) {
    throw new Error('INDEC_API_KEY is required to query the INDEC API')
  }

  const filas = []
  let offset = 0

  while (true) {
    const pagina = await pedirPagina(
      urlTablaIndec(tabla, offset, pageSize, { order, filtros, select }),
      token,
      fetchImpl,
    )
    filas.push(...pagina)
    if (pagina.length < pageSize) break
    offset += pagina.length
  }

  return filas
}

export async function extraerTablaEph(
  tabla,
  { token, fetchImpl = fetch, pageSize = TAMANO_PAGINA } = {},
) {
  return extraerTablaIndec(tabla, {
    token,
    fetchImpl,
    pageSize,
    order: 'area_geografica_nom,periodo',
  })
}

export async function extraerPobrezaEph(opciones = {}) {
  return extraerTablaEph(TABLA_POBREZA, opciones)
}

export async function extraerMercadoEph(opciones = {}) {
  return extraerTablaEph(TABLA_MERCADO, opciones)
}

export async function extraerEph({
  env = process.env,
  fetchImpl = fetch,
} = {}) {
  const token = leerClaveIndec(env)
  if (!token) {
    console.log(
      'EPH: se omite la extracción porque falta la variable de entorno INDEC_API_KEY',
    )
    return { omitido: true, pobreza: [], mercado: [] }
  }

  const [pobreza, mercado] = await Promise.all([
    extraerPobrezaEph({ token, fetchImpl }),
    extraerMercadoEph({ token, fetchImpl }),
  ])

  return { omitido: false, pobreza, mercado }
}
