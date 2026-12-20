import * as XLSX from 'xlsx'
import {
  HOJA_PRECIOS_GBA,
  HOJA_PRECIOS_REGIONALES,
  REGIONES_PRECIOS_PROMEDIO,
} from '@/finanzas/indices/ipc/precios-promedio/catalogo.js'
import {
  anioDesdeEncabezado,
  claveCelda,
  mesDesdeEncabezado,
  periodoMensual,
  precioCuadro,
  textoCelda,
} from '@/finanzas/indices/ipc/precios-promedio/parseo/valores.js'

const REGION_POR_FUENTE = new Map(
  REGIONES_PRECIOS_PROMEDIO.map(region => [claveCelda(region.fuente), region]),
)

export function leerLibroPreciosPromedio(buffer) {
  return XLSX.read(buffer, { type: 'buffer', cellDates: false })
}

function filasDeHoja(libro, nombre) {
  const hoja = libro.SheetNames.find(
    item => claveCelda(item) === claveCelda(nombre),
  )
  if (!hoja) {
    throw new Error(`Missing sheet ${nombre}`)
  }
  return XLSX.utils.sheet_to_json(libro.Sheets[hoja], {
    header: 1,
    raw: true,
    defval: null,
  })
}

function encontrarFila(filas, predicado, etiqueta) {
  const indice = filas.findIndex(fila => predicado(fila || []))
  if (indice < 0) {
    throw new Error(`Missing ${etiqueta}`)
  }
  return indice
}

function periodosDeHoja(filas, filaAnios, filaMeses, columnaInicio) {
  const periodos = []
  let anio = null
  const ancho = Math.max(
    (filas[filaAnios] || []).length,
    (filas[filaMeses] || []).length,
  )
  for (let columna = columnaInicio; columna < ancho; columna++) {
    const anioCelda = anioDesdeEncabezado(filas[filaAnios]?.[columna])
    if (anioCelda) anio = anioCelda
    const mes = mesDesdeEncabezado(filas[filaMeses]?.[columna])
    const periodo = periodoMensual(anio, mes)
    if (!periodo) continue
    periodos.push({ columna, periodo })
  }
  if (!periodos.length) {
    throw new Error('Missing monthly period headers')
  }
  return periodos
}

function esFilaProducto(nombre) {
  const clave = claveCelda(nombre)
  if (!clave) return false
  if (clave.startsWith('nota')) return false
  if (clave.startsWith('fuente')) return false
  if (clave.startsWith('dato que no corresponde')) return false
  return true
}

function parsearHojaRegional(filas) {
  const filaEncabezado = encontrarFila(
    filas,
    fila =>
      claveCelda(fila[0]) === 'region' &&
      claveCelda(fila[1]).includes('producto'),
    'regional header row',
  )
  const periodos = periodosDeHoja(filas, filaEncabezado, filaEncabezado + 1, 3)
  const observaciones = []
  const productos = new Map()

  for (const fila of filas.slice(filaEncabezado + 1)) {
    const region = REGION_POR_FUENTE.get(claveCelda(fila?.[0]))
    const nombre = textoCelda(fila?.[1])
    const unidad = textoCelda(fila?.[2])
    if (!region || !esFilaProducto(nombre) || !unidad) continue

    if (!productos.has(nombre)) {
      productos.set(nombre, { nombre, unidad })
    } else if (productos.get(nombre).unidad !== unidad) {
      throw new Error(`Unit mismatch for ${nombre}`)
    }

    for (const { columna, periodo } of periodos) {
      observaciones.push({
        periodo,
        regionId: region.id,
        nombre,
        unidad,
        precio: precioCuadro(fila?.[columna]),
      })
    }
  }

  if (productos.size < 1) {
    throw new Error('Regional sheet produced no products')
  }

  const regiones = new Set(observaciones.map(item => item.regionId))
  for (const region of REGIONES_PRECIOS_PROMEDIO) {
    if (!regiones.has(region.id)) {
      throw new Error(`Missing region ${region.id}`)
    }
  }

  return {
    productos: [...productos.values()],
    observaciones,
    periodos: periodos.map(item => item.periodo),
  }
}

function parsearHojaGba(filas) {
  const filaEncabezado = encontrarFila(
    filas,
    fila =>
      claveCelda(fila[0]).includes('variedad') &&
      claveCelda(fila[1]).includes('unidad'),
    'GBA header row',
  )
  const periodos = periodosDeHoja(filas, filaEncabezado, filaEncabezado + 1, 2)
  const observaciones = []
  const productos = new Map()

  for (const fila of filas.slice(filaEncabezado + 1)) {
    const nombre = textoCelda(fila?.[0])
    const unidad = textoCelda(fila?.[1])
    if (!esFilaProducto(nombre) || !unidad) continue

    if (!productos.has(nombre)) {
      productos.set(nombre, { nombre, unidad })
    }

    for (const { columna, periodo } of periodos) {
      observaciones.push({
        periodo,
        regionId: 'gba',
        nombre,
        unidad,
        precio: precioCuadro(fila?.[columna]),
      })
    }
  }

  if (productos.size < 1) {
    throw new Error('GBA sheet produced no products')
  }

  return {
    productos: [...productos.values()],
    observaciones,
    periodos: periodos.map(item => item.periodo),
  }
}

export function parsearLibroPreciosPromedio(buffer) {
  const libro = leerLibroPreciosPromedio(buffer)
  return {
    regional: parsearHojaRegional(filasDeHoja(libro, HOJA_PRECIOS_REGIONALES)),
    gba: parsearHojaGba(filasDeHoja(libro, HOJA_PRECIOS_GBA)),
  }
}
