import * as XLSX from 'xlsx'
import { COLUMNAS_PONDERACION } from '@/finanzas/indices/ipc/catalogo.js'

const REGIONES = Object.keys(COLUMNAS_PONDERACION)

function texto(valor) {
  return String(valor ?? '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function clave(valor) {
  return texto(valor).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

function numero(valor) {
  if (valor == null || valor === '') return null
  const n = Number(valor)
  return Number.isFinite(n) ? n : null
}

function porcentaje(valor) {
  const n = numero(valor)
  if (n == null) return null
  const pct = n <= 1 ? n * 100 : n
  return Math.round(pct * 10000) / 10000
}

function leerHoja(buffer, nombre) {
  const libro = XLSX.read(buffer, { type: 'buffer' })
  const hojaNombre =
    libro.SheetNames.find(item => clave(item) === clave(nombre)) ||
    libro.SheetNames[0]
  if (!hojaNombre) throw new Error('Missing workbook sheet')
  return XLSX.utils.sheet_to_json(libro.Sheets[hojaNombre], {
    header: 1,
    raw: true,
    defval: null,
  })
}

function ponderacionesDeFila(fila, indices) {
  const ponderaciones = {}
  for (const regionId of REGIONES) {
    const valor = porcentaje(fila[indices[regionId]])
    if (valor != null) ponderaciones[regionId] = valor
  }
  return Object.keys(ponderaciones).length ? ponderaciones : null
}

function indicesColumnas(filaEncabezado, alias = {}) {
  const indices = {}
  for (const [regionId, nombre] of Object.entries(COLUMNAS_PONDERACION)) {
    const candidatos = [nombre, ...(alias[regionId] || [])]
    const indice = filaEncabezado.findIndex(celda =>
      candidatos.some(candidato => clave(celda) === clave(candidato)),
    )
    if (indice >= 0) indices[regionId] = indice
  }
  return indices
}

export function parsearPonderadoresIpc(buffer) {
  const filas = leerHoja(buffer, 'Hoja1')
  const encabezado = filas.find(fila => clave(fila?.[0]) === 'codigo')
  if (!encabezado) throw new Error('Missing COICOP weights header')
  const indices = indicesColumnas(encabezado)
  const porCodigo = new Map()

  for (const fila of filas) {
    const codigo = texto(fila?.[0])
    if (!codigo || clave(codigo) === 'codigo') continue
    const ponderaciones = ponderacionesDeFila(fila, indices)
    if (ponderaciones) porCodigo.set(codigo, ponderaciones)
  }

  return porCodigo
}

function bloquePorTitulo(filas, fragmento) {
  const inicio = filas.findIndex(fila =>
    clave(fila?.[0]).includes(clave(fragmento)),
  )
  if (inicio < 0) return []
  return filas.slice(inicio)
}

export function parsearPonderacionesAperturas(buffer) {
  const filas = leerHoja(buffer, 'Ponderaciones')
  const porDescripcion = new Map()

  const categorias = bloquePorTitulo(filas, 'segun categorias')
  const bienes = bloquePorTitulo(filas, 'segun bienes y servicios')

  for (const bloque of [categorias, bienes]) {
    const encabezadoIdx = bloque.findIndex(fila =>
      ['categorias', 'bienes y servicios'].includes(clave(fila?.[0])),
    )
    if (encabezadoIdx < 0) continue
    const indices = indicesColumnas(bloque[encabezadoIdx], {
      noreste: ['NEA'],
      noroeste: ['NOA'],
    })
    for (const fila of bloque.slice(encabezadoIdx + 1)) {
      const descripcion = texto(fila?.[0])
      if (!descripcion || clave(descripcion).startsWith('fuente')) break
      const ponderaciones = ponderacionesDeFila(fila, indices)
      if (ponderaciones) porDescripcion.set(clave(descripcion), ponderaciones)
    }
  }

  return porDescripcion
}

export function parsearImportanciaRegiones(buffer) {
  const filas = leerHoja(buffer, 'Ponderaciones')
  const fila = filas.find(item =>
    clave(item?.[0]).includes('importancia relativa de la region'),
  )
  if (!fila) throw new Error('Missing regional importance row')

  const encabezado = filas.find(item => clave(item?.[0]) === 'divisiones')
  if (!encabezado)
    throw new Error('Missing divisions header for regional importance')

  const indices = indicesColumnas(encabezado, {
    noreste: ['NEA'],
    noroeste: ['NOA'],
  })

  const importancia = {}
  for (const regionId of REGIONES) {
    const valor = numero(fila[indices[regionId]])
    if (valor != null) importancia[regionId] = valor
  }
  return importancia
}

export function ponderacionNacional(ponderaciones, importancia) {
  if (!ponderaciones || !importancia) return null
  let suma = 0
  let peso = 0
  for (const regionId of REGIONES) {
    const valor = ponderaciones[regionId]
    const share = importancia[regionId]
    if (valor == null || share == null) continue
    suma += valor * share
    peso += share
  }
  if (!peso) return null
  return Math.round((suma / peso) * 10000) / 10000
}

export function ponderacionesConNacional(ponderaciones, importancia) {
  if (!ponderaciones) return undefined
  const nacional = ponderacionNacional(ponderaciones, importancia)
  return nacional == null
    ? { ...ponderaciones }
    : { nacional, ...ponderaciones }
}

export function claveDescripcion(valor) {
  return clave(valor)
}
