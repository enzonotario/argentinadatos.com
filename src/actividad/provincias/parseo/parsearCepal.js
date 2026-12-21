import * as XLSX from 'xlsx'
import { clasificarJurisdiccion } from '@/actividad/provincias/provincias.js'
import {
  actualizacionDesdePortada,
  anioCelda,
  estadoDesdeNota,
  numeroCelda,
  textoCelda,
} from '@/actividad/provincias/parseo/valores.js'

const COLUMNAS_DATOS = [
  'jur_nombre',
  'jur_id',
  'sector_nombre',
  'sector_id',
  'rama_nombre',
  'rama_id',
  'periodo',
  'valor',
  'nota',
]

export function leerLibroCepal(buffer) {
  return XLSX.read(buffer, { type: 'buffer', cellDates: false })
}

function filasDeHoja(libro, nombre) {
  const hoja = libro.Sheets[nombre]
  if (!hoja) {
    throw new Error(`CEPAL workbook is missing sheet ${nombre}`)
  }
  return XLSX.utils.sheet_to_json(hoja, {
    header: 1,
    raw: true,
    defval: null,
  })
}

function indiceColumnas(encabezado) {
  const indices = {}
  for (let i = 0; i < (encabezado || []).length; i++) {
    const clave = textoCelda(encabezado[i]).toLowerCase()
    if (clave) indices[clave] = i
  }
  for (const columna of COLUMNAS_DATOS) {
    if (indices[columna] == null) {
      throw new Error(`CEPAL Datos sheet is missing column ${columna}`)
    }
  }
  return indices
}

export function parsearLibroCepal(buffer) {
  const libro = leerLibroCepal(buffer)
  const portada = filasDeHoja(libro, 'Portada')
  const actualizacion = actualizacionDesdePortada(portada)
  if (!actualizacion) {
    throw new Error('CEPAL Portada sheet has no update label')
  }

  const filas = filasDeHoja(libro, 'Datos')
  if (!filas.length) {
    throw new Error('CEPAL Datos sheet is empty')
  }
  const columnas = indiceColumnas(filas[0])
  const registros = []

  for (let i = 1; i < filas.length; i++) {
    const fila = filas[i] || []
    const jurNombre = textoCelda(fila[columnas.jur_nombre])
    const jurId = fila[columnas.jur_id]
    if (!jurNombre && (jurId == null || jurId === '')) continue

    const jurisdiccion = clasificarJurisdiccion(jurId)
    if (!jurisdiccion) {
      throw new Error(`CEPAL Datos has unknown jurisdiction ${jurId}`)
    }

    const anio = anioCelda(fila[columnas.periodo])
    const valor = numeroCelda(fila[columnas.valor])
    const sectorId = textoCelda(fila[columnas.sector_id])
    const ramaId = textoCelda(fila[columnas.rama_id])
    if (!anio || !sectorId || !ramaId) {
      throw new Error(`CEPAL Datos row ${i + 1} is incomplete`)
    }

    registros.push({
      ...jurisdiccion,
      jurNombre,
      sectorId,
      sector: textoCelda(fila[columnas.sector_nombre]),
      ramaId,
      rama: textoCelda(fila[columnas.rama_nombre]),
      anio,
      valor,
      estado: estadoDesdeNota(fila[columnas.nota]),
    })
  }

  if (!registros.length) {
    throw new Error('CEPAL Datos sheet produced no rows')
  }

  return { actualizacion, registros }
}
