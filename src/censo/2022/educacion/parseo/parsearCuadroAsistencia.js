import * as XLSX from 'xlsx'
import {
  parsearEnteroCenso,
  nombreDepartamentoDesdeTitulo,
} from '@/censo/2022/educacion/parseo/parsearCuadroEducacion.js'
import { normalizarNombre } from '@/geo/normalizacion/nombres.js'

const HOJAS_IGNORADAS = new Set(['caratula', 'indice'])

function mapaColumnas(filas) {
  const filaCondicion = filas.find(fila =>
    (fila || []).some(celda =>
      normalizarNombre(celda).includes('nunca asistio'),
    ),
  )
  if (!filaCondicion) {
    throw new Error('Attendance table is missing the Nunca asistió header')
  }

  const columnas = {}
  for (let i = 0; i < filaCondicion.length; i++) {
    const encabezado = normalizarNombre(filaCondicion[i])
    if (encabezado.includes('nunca asistio')) columnas.nunca = i
    else if (encabezado.includes('no asiste pero asistio')) columnas.asistio = i
    else if (encabezado === 'poblacion que asiste') columnas.asiste = i
  }

  const filaPoblacion = filas.find(fila =>
    (fila || []).some(
      celda =>
        normalizarNombre(celda) === 'poblacion en viviendas particulares',
    ),
  )
  if (filaPoblacion) {
    columnas.poblacion = filaPoblacion.findIndex(
      celda =>
        normalizarNombre(celda) === 'poblacion en viviendas particulares',
    )
  }

  if (
    columnas.poblacion == null ||
    columnas.asiste == null ||
    columnas.asistio == null ||
    columnas.nunca == null
  ) {
    throw new Error('Attendance table is missing a required column')
  }

  return columnas
}

function filaTotal(filas) {
  const fila = filas.find(item => normalizarNombre(item?.[0]) === 'total')
  if (!fila) throw new Error('Attendance table is missing the Total row')
  return fila
}

function filaCeroACuatro(filas) {
  const indiceTotal = filas.findIndex(
    item => normalizarNombre(item?.[0]) === 'total',
  )
  for (let i = indiceTotal + 1; i < filas.length; i++) {
    const sexo = normalizarNombre(filas[i]?.[0])
    if (sexo.startsWith('mujer') || sexo.startsWith('varon')) break
    if (normalizarNombre(filas[i]?.[1]) === '0 4') return filas[i]
  }
  throw new Error('Attendance table is missing the 0-4 age group')
}

function conteosFila(fila, columnas) {
  return {
    poblacion: parsearEnteroCenso(fila[columnas.poblacion]),
    asiste: parsearEnteroCenso(fila[columnas.asiste]),
    asistio: parsearEnteroCenso(fila[columnas.asistio]),
    nunca: parsearEnteroCenso(fila[columnas.nunca]),
  }
}

export function parsearHojaAsistencia(filas) {
  const columnas = mapaColumnas(filas)
  const total = conteosFila(filaTotal(filas), columnas)
  const menores = conteosFila(filaCeroACuatro(filas), columnas)

  const poblacion = total.poblacion - menores.poblacion
  const asiste = total.asiste - menores.asiste
  const asistio = total.asistio - menores.asistio
  const nunca = total.nunca - menores.nunca
  const suma = asiste + asistio + nunca

  if (poblacion !== suma) {
    throw new Error(
      `Attendance 5+ counts sum to ${suma}, expected population ${poblacion}`,
    )
  }

  return {
    titulo: String(filas[1]?.[0] || filas[0]?.[0] || ''),
    total: poblacion,
    asiste,
    asistio,
    nunca,
  }
}

export function parsearLibroAsistencia(buffer) {
  const libro = XLSX.read(buffer, { type: 'buffer' })
  const hojas = []

  for (const nombre of libro.SheetNames) {
    if (HOJAS_IGNORADAS.has(normalizarNombre(nombre))) continue

    const filas = XLSX.utils.sheet_to_json(libro.Sheets[nombre], {
      header: 1,
      raw: true,
      defval: null,
    })
    const parseada = parsearHojaAsistencia(filas)
    hojas.push({
      hoja: nombre,
      ...parseada,
      departamento: nombreDepartamentoDesdeTitulo(parseada.titulo),
    })
  }

  const jurisdiccion = hojas.find(hoja => !hoja.departamento)
  const departamentos = hojas.filter(hoja => hoja.departamento)

  if (!jurisdiccion) {
    throw new Error(
      'Attendance workbook is missing the jurisdiction total sheet',
    )
  }

  return { jurisdiccion, departamentos }
}
