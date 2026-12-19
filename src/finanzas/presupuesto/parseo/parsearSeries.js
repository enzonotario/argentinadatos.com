import { readFile } from 'node:fs/promises'
import { FINALIDADES } from '@/finanzas/presupuesto/catalogo.js'
import { pesosAMillones } from '@/finanzas/presupuesto/parseo/csv.js'

export function parsearSerieFinfunTexto(texto) {
  const lineas = String(texto || '')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter(linea => linea.trim())

  if (lineas.length < 2) {
    throw new Error('finalidad/funcion series CSV is empty')
  }

  const encabezados = lineas[0].split(',').map(celda => celda.trim())
  const porAnio = {}

  for (const linea of lineas.slice(1)) {
    const celdas = linea.split(',')
    const fila = Object.fromEntries(
      encabezados.map((clave, i) => [clave, (celdas[i] || '').trim()]),
    )
    const anio = Number.parseInt(fila.ejercicio_presupuestario, 10)
    if (!Number.isFinite(anio)) continue

    const finalidades = FINALIDADES.map(finalidad => {
      const funciones = finalidad.funciones.map(funcion => ({
        id: funcion.id,
        nombre: funcion.nombre,
        devengado: pesosAMillones(
          fila[`finalidad${finalidad.id}_funcion${funcion.id}`],
        ),
      }))
      const devengado = funciones.reduce(
        (acc, funcion) => acc + (funcion.devengado || 0),
        0,
      )
      return {
        id: finalidad.id,
        nombre: finalidad.nombre,
        devengado: Math.round(devengado * 10000) / 10000,
        funciones,
      }
    })

    porAnio[anio] = {
      anio,
      pib: pesosAMillones(fila.pib),
      finalidades,
    }
  }

  const anios = Object.keys(porAnio)
    .map(anio => Number.parseInt(anio, 10))
    .sort((a, b) => a - b)

  if (!anios.length) {
    throw new Error('finalidad/funcion series CSV produced no years')
  }

  return { anios, porAnio }
}

export function parsearSeriePibTexto(texto) {
  const lineas = String(texto || '')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter(linea => linea.trim())

  if (lineas.length < 2) {
    throw new Error('GDP series CSV is empty')
  }

  const encabezados = lineas[0].split(',').map(celda => celda.trim())
  const porAnio = {}

  for (const linea of lineas.slice(1)) {
    const celdas = linea.split(',')
    const fila = Object.fromEntries(
      encabezados.map((clave, i) => [clave, (celdas[i] || '').trim()]),
    )
    const anio = Number.parseInt(fila.ejercicio_presupuestario, 10)
    if (!Number.isFinite(anio)) continue

    porAnio[anio] = {
      anio,
      ingreso: pesosAMillones(fila.ingreso),
      gasto: pesosAMillones(fila.gasto),
      pib: pesosAMillones(fila.pib),
    }
  }

  const anios = Object.keys(porAnio)
    .map(anio => Number.parseInt(anio, 10))
    .sort((a, b) => a - b)

  if (!anios.length) {
    throw new Error('GDP series CSV produced no years')
  }

  return { anios, porAnio }
}

export async function parsearSerieFinfunArchivo(rutaArchivo) {
  const texto = await readFile(rutaArchivo, 'utf8')
  return parsearSerieFinfunTexto(texto)
}

export async function parsearSeriePibArchivo(rutaArchivo) {
  const texto = await readFile(rutaArchivo, 'utf8')
  return parsearSeriePibTexto(texto)
}

export function gastoDevengadoFinfun(bloque) {
  if (!bloque?.finalidades) return null
  const total = bloque.finalidades.reduce(
    (acc, finalidad) => acc + (finalidad.devengado || 0),
    0,
  )
  return Math.round(total * 10000) / 10000
}
