import { createReadStream } from 'node:fs'
import { createInterface } from 'node:readline'
import * as XLSX from 'xlsx'
import { existeRuta, leerRuta } from '@/utils/rutas.js'
import { PROVINCIA_IDS } from '@/finanzas/provincias/provincias.js'

export const URL_POBLACION_CSV_2022 =
  'https://www.indec.gob.ar/ftp/cuadros/poblacion/base_estimaciones_pob_deptos_2022_2035.csv'
export const URL_POBLACION_PROVINCIAS_2010 =
  'https://www.indec.gob.ar/ftp/cuadros/poblacion/c1_proyecciones_prov_2010_2040.xls'

function parsearEntero(valor) {
  if (valor == null) return null
  const limpio = String(valor).trim()
  if (!limpio || limpio.toUpperCase() === 'NA') return null
  const n = Number.parseInt(limpio.replace(/\./g, ''), 10)
  return Number.isFinite(n) ? n : null
}

export function agregarPoblacionDepartamental(filas) {
  const mapa = new Map()

  for (const fila of filas || []) {
    const idDepto = String(fila.id || '').padStart(5, '0')
    const provinciaId = idDepto.slice(0, 2)
    const anio = Number.parseInt(fila.anio, 10)
    const poblacion = Number.parseInt(fila.poblacion, 10)

    if (!PROVINCIA_IDS.includes(provinciaId)) continue
    if (!Number.isFinite(anio) || !Number.isFinite(poblacion)) continue

    const clave = `${provinciaId}|${anio}`
    mapa.set(clave, (mapa.get(clave) || 0) + poblacion)
  }

  return mapa
}

export function poblacionProvincialDesdeGeoPublicado() {
  if (!existeRuta('/geo/poblacion/departamentos')) return new Map()
  const publicado = leerRuta('/geo/poblacion/departamentos')
  if (!publicado?.poblacion?.length) return new Map()
  return agregarPoblacionDepartamental(publicado.poblacion)
}

export async function parsearPoblacionCsvDepartamental(rutaArchivo) {
  const stream = createReadStream(rutaArchivo, { encoding: 'utf8' })
  const lector = createInterface({ input: stream, crlfDelay: Infinity })
  const filas = []
  let encabezados = null

  for await (const linea of lector) {
    const limpia = linea.replace(/^\uFEFF/, '')
    if (!limpia.trim()) continue

    const celdas = limpia.split(';')
    if (!encabezados) {
      encabezados = celdas.map(celda => celda.trim())
      continue
    }

    const fila = Object.fromEntries(
      encabezados.map((clave, i) => [clave, (celdas[i] || '').trim()]),
    )
    const provinciaId = String(fila['Jurisdicción'] || '').padStart(2, '0')
    const anio = Number.parseInt(fila.Fecha, 10)
    const poblacion = parsearEntero(fila['Población'])

    if (!PROVINCIA_IDS.includes(provinciaId)) continue
    if (!Number.isFinite(anio) || poblacion == null) continue

    filas.push({
      id: `${provinciaId}000`,
      anio,
      poblacion,
    })
  }

  return agregarPoblacionDepartamental(filas)
}

export function parsearPoblacionProvincialXls(buffer) {
  const libro = XLSX.read(buffer, { type: 'buffer' })
  const mapa = new Map()

  for (const nombreHoja of libro.SheetNames) {
    const provinciaId = String(nombreHoja).slice(0, 2)
    if (!PROVINCIA_IDS.includes(provinciaId)) continue

    const filas = XLSX.utils.sheet_to_json(libro.Sheets[nombreHoja], {
      header: 1,
      defval: null,
      raw: true,
    })

    for (const fila of filas) {
      const anio = Number.parseInt(fila?.[0], 10)
      const poblacion = Number.parseInt(fila?.[1], 10)
      if (!Number.isFinite(anio) || !Number.isFinite(poblacion)) continue
      mapa.set(`${provinciaId}|${anio}`, poblacion)
    }
  }

  return mapa
}

export function combinarPoblacionProvincial({
  geo = new Map(),
  csv2022 = new Map(),
  provincias2010 = new Map(),
} = {}) {
  const mapa = new Map()

  for (const [clave, valor] of provincias2010) {
    const anio = Number.parseInt(clave.split('|')[1], 10)
    if (anio >= 2010 && anio <= 2021) mapa.set(clave, valor)
  }

  for (const [clave, valor] of csv2022) {
    mapa.set(clave, valor)
  }

  for (const [clave, valor] of geo) {
    mapa.set(clave, valor)
  }

  return mapa
}

export function poblacionDeProvincia(mapa, provinciaId, anio) {
  if (!mapa) return null
  const valor = mapa.get(`${provinciaId}|${anio}`)
  return Number.isFinite(valor) ? valor : null
}
