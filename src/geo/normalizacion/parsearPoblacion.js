import { createReadStream } from 'node:fs'
import { createInterface } from 'node:readline'
import {
  normalizarNombre,
  resolverNombreDepartamento,
  resolverProvinciaId,
} from '@/geo/normalizacion/nombres.js'

const NUMERO_MILES = /\d{1,3}(?:\.\d{3})+|\d+/g

export function parsearEnteroPoblacion(valor) {
  if (valor == null) return null
  const limpio = String(valor).trim()
  if (!limpio || limpio.toUpperCase() === 'NA') return null
  const n = Number.parseInt(limpio.replace(/\./g, ''), 10)
  return Number.isFinite(n) ? n : null
}

export function indexarDepartamentosPorNombre(coleccion) {
  const indice = new Map()

  for (const feature of coleccion.features || []) {
    const { id, nombre, provinciaId } = feature.properties
    indice.set(`${provinciaId}|${normalizarNombre(nombre)}`, id)
  }

  return indice
}

export function parsearPoblacionPdfLayout(texto, indiceNombres) {
  const lineas = String(texto).split(/\r?\n/)
  const filas = []
  let provinciaId = null
  let enAmbosSexos = false
  let anios = null

  for (const linea of lineas) {
    const raw = linea.trim()
    if (!raw) continue

    if (raw.startsWith('Cuadro 1.')) {
      enAmbosSexos = false
      anios = null
      continue
    }

    if (raw.includes('Años 2010-2025') || raw.includes('Años 2010–2025')) {
      const encontrado = resolverProvinciaId(raw)
      if (encontrado) provinciaId = encontrado
      continue
    }

    if (raw === 'Ambos sexos' || raw.startsWith('Ambos sexos')) {
      enAmbosSexos = true
      anios = null
      continue
    }

    if (
      raw === 'Varones' ||
      raw === 'Mujeres' ||
      raw.startsWith('Varones') ||
      raw.startsWith('Mujeres')
    ) {
      enAmbosSexos = false
      anios = null
      continue
    }

    if (!enAmbosSexos || !provinciaId) continue

    const aniosLinea = [...raw.matchAll(/\b(20\d{2})\b/g)].map(match =>
      Number.parseInt(match[1], 10),
    )
    if (aniosLinea.length >= 6 && !/\d{1,3}\.\d{3}/.test(raw)) {
      anios = aniosLinea
      continue
    }

    if (!anios) continue
    if (
      raw.startsWith('Total') ||
      raw.startsWith('Fuente') ||
      raw.startsWith('(') ||
      raw.includes('INDEC') ||
      raw.startsWith('24 partidos') ||
      raw.startsWith('Interior de la provincia')
    ) {
      continue
    }

    const coincidencias = [...raw.matchAll(NUMERO_MILES)]
    if (coincidencias.length < anios.length) continue

    const valoresMatch = coincidencias.slice(-anios.length)
    const valores = valoresMatch.map(match =>
      Number.parseInt(match[0].replace(/\./g, ''), 10),
    )
    let nombre = raw.slice(0, valoresMatch[0].index).trim()

    if (provinciaId === '02' && /^\d{1,2}$/.test(nombre)) {
      nombre = `Comuna ${Number.parseInt(nombre, 10)}`
    }

    const claveNombre = resolverNombreDepartamento(provinciaId, nombre)
    const id = indiceNombres.get(`${provinciaId}|${claveNombre}`)
    if (!id) continue

    for (let i = 0; i < anios.length; i++) {
      const anio = anios[i]
      if (anio < 2010 || anio > 2021) continue
      filas.push({ id, anio, poblacion: valores[i] })
    }
  }

  return filas
}

export async function parsearPoblacionCsv2022(rutaArchivo) {
  const stream = createReadStream(rutaArchivo, { encoding: 'utf8' })
  const lector = createInterface({ input: stream, crlfDelay: Infinity })
  const acumulado = new Map()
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
    const id = String(fila['Código departamento'] || '').padStart(5, '0')
    const anio = Number.parseInt(fila.Fecha, 10)
    const poblacion = parsearEnteroPoblacion(fila.Población)

    if (!id || !Number.isFinite(anio) || poblacion == null) continue

    const clave = `${id}|${anio}`
    acumulado.set(clave, (acumulado.get(clave) || 0) + poblacion)
  }

  return [...acumulado.entries()].map(([clave, poblacion]) => {
    const [id, anio] = clave.split('|')
    return { id, anio: Number.parseInt(anio, 10), poblacion }
  })
}

export function mapaPoblacion(filas) {
  const mapa = new Map()
  for (const fila of filas) {
    mapa.set(`${fila.id}|${fila.anio}`, fila.poblacion)
  }
  return mapa
}

export function ordenarPoblacion(filas) {
  return filas
    .slice()
    .sort((a, b) => a.anio - b.anio || a.id.localeCompare(b.id))
}
