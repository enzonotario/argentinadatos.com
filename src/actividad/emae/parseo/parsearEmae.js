import * as XLSX from 'xlsx'
import { resolverSectorEmae } from '@/actividad/emae/catalogo.js'
import {
  anioDesdeEtiqueta,
  esFilaPie,
  fechaMensual,
  mesDesdeEtiqueta,
  numeroEmae,
} from '@/actividad/emae/parseo/valores.js'

export function leerLibroEmae(buffer) {
  return XLSX.read(buffer, { type: 'buffer', cellDates: false })
}

function filasDeHoja(libro, nombreEsperado) {
  const nombre = libro.SheetNames.find(
    item => item.trim().toLowerCase() === nombreEsperado.trim().toLowerCase(),
  )
  if (!nombre) {
    throw new Error(`EMAE workbook is missing sheet ${nombreEsperado}`)
  }
  return XLSX.utils.sheet_to_json(libro.Sheets[nombre], {
    header: 1,
    raw: true,
    defval: null,
  })
}

function recorrerMensual(filas, visitar) {
  let anio = null
  for (const fila of filas || []) {
    if (esFilaPie(fila?.[0]) || esFilaPie(fila?.[1])) break
    const anioFila = anioDesdeEtiqueta(fila?.[0])
    if (anioFila) anio = anioFila
    const mes = mesDesdeEtiqueta(fila?.[1])
    if (!anio || !mes) continue
    visitar({ fecha: fechaMensual(anio, mes), fila })
  }
}

function variacionInteranualGeneral(fecha, valor) {
  if (fecha.startsWith('2004-')) return null
  return numeroEmae(valor)
}

export function parsearLibroEmaeGeneral(buffer) {
  const libro = leerLibroEmae(buffer)
  const nombreHoja =
    libro.SheetNames.find(item => /tabla/i.test(item)) || libro.SheetNames[0]
  if (!nombreHoja) {
    throw new Error('EMAE general workbook has no sheets')
  }
  const filas = XLSX.utils.sheet_to_json(libro.Sheets[nombreHoja], {
    header: 1,
    raw: true,
    defval: null,
  })

  const series = []
  recorrerMensual(filas, ({ fecha, fila }) => {
    series.push({
      fecha,
      original: numeroEmae(fila[2]),
      variacionInteranual: variacionInteranualGeneral(fecha, fila[3]),
      desestacionalizada: numeroEmae(fila[4]),
      tendenciaCiclo: numeroEmae(fila[6]),
    })
  })

  if (!series.length) {
    throw new Error('EMAE general workbook produced no monthly rows')
  }
  return series
}

function columnasSector(fila) {
  const columnas = []
  for (let columna = 0; columna < (fila || []).length; columna++) {
    const sector = resolverSectorEmae(fila[columna])
    if (!sector) continue
    columnas.push({ columna, sector })
  }
  return columnas
}

function indiceEncabezadoSectores(filas) {
  return filas.findIndex(fila => columnasSector(fila).length >= 8)
}

function parsearCuadroSector(filas, campo) {
  const encabezado = indiceEncabezadoSectores(filas)
  if (encabezado < 0) {
    throw new Error('EMAE sector sheet has no sector headers')
  }
  const columnas = columnasSector(filas[encabezado])
  const filasSector = []
  recorrerMensual(filas, ({ fecha, fila }) => {
    for (const { columna, sector } of columnas) {
      filasSector.push({
        fecha,
        sectorId: sector.id,
        sector: sector.nombre,
        [campo]: numeroEmae(fila[columna]),
      })
    }
  })
  return { columnas: columnas.map(item => item.sector), filas: filasSector }
}

export function parsearLibroEmaeSectores(buffer) {
  const libro = leerLibroEmae(buffer)
  const indices = parsearCuadroSector(
    filasDeHoja(libro, 'Tabla Letras'),
    'indice',
  )
  const yoy = parsearCuadroSector(
    filasDeHoja(libro, 'Tabla Var Letras'),
    'variacionInteranual',
  )

  const yoyPorClave = new Map(
    yoy.filas.map(fila => [`${fila.fecha}|${fila.sectorId}`, fila]),
  )
  const sectores = indices.filas.map(fila => {
    const extra = yoyPorClave.get(`${fila.fecha}|${fila.sectorId}`)
    return {
      fecha: fila.fecha,
      sectorId: fila.sectorId,
      sector: fila.sector,
      indice: fila.indice,
      variacionInteranual: extra ? extra.variacionInteranual : null,
    }
  })

  if (!sectores.length) {
    throw new Error('EMAE sector workbook produced no monthly rows')
  }

  const catalogo = []
  const vistos = new Set()
  for (const item of [...indices.columnas, ...yoy.columnas]) {
    if (vistos.has(item.id)) continue
    vistos.add(item.id)
    catalogo.push(item)
  }

  return { sectores, catalogo }
}
