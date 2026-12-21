import * as XLSX from 'xlsx'
import {
  HOJA_INSUMOS_INDICE,
  HOJA_INSUMOS_YOY,
  HOJA_ISAC_GENERAL,
  resolverInsumo,
} from '@/actividad/isac/catalogo.js'
import {
  anioDesdeEtiqueta,
  claveCelda,
  esFilaPie,
  fechaMensual,
  mesDesdeEtiqueta,
  numeroIsac,
} from '@/actividad/isac/parseo/valores.js'

export function leerLibroIsac(buffer) {
  return XLSX.read(buffer, { type: 'buffer', cellDates: false })
}

function filasDeHoja(libro, nombreEsperado) {
  const clave = claveCelda(nombreEsperado)
  const nombre = libro.SheetNames.find(item => claveCelda(item) === clave)
  if (!nombre) {
    throw new Error(`ISAC workbook is missing sheet ${nombreEsperado}`)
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

function indiceEncabezadoInsumos(filas) {
  return filas.findIndex(fila => {
    const celdas = fila || []
    const tienePeriodo = celdas.some(celda => claveCelda(celda) === 'periodo')
    const insumos = celdas.filter(celda => resolverInsumo(celda)).length
    return tienePeriodo && insumos >= 2
  })
}

function columnasInsumo(fila) {
  const columnas = []
  for (let columna = 0; columna < (fila || []).length; columna++) {
    const insumo = resolverInsumo(fila[columna])
    if (!insumo) continue
    columnas.push({ columna, insumo })
  }
  return columnas
}

export function parsearCuadroGeneral(filas) {
  const series = []
  recorrerMensual(filas, ({ fecha, fila }) => {
    series.push({
      fecha,
      original: numeroIsac(fila[2]),
      desestacionalizado: numeroIsac(fila[6]),
      tendenciaCiclo: numeroIsac(fila[9]),
      variacionInteranual: numeroIsac(fila[3]),
      variacionMensual: numeroIsac(fila[7]),
    })
  })
  if (!series.length) {
    throw new Error('ISAC Cuadro 1 produced no monthly rows')
  }
  return series
}

function parsearCuadroInsumos(filas, campo) {
  const encabezado = indiceEncabezadoInsumos(filas)
  if (encabezado < 0) {
    throw new Error('ISAC insumos sheet has no input headers')
  }
  const columnas = columnasInsumo(filas[encabezado])
  if (!columnas.length) {
    throw new Error('ISAC insumos sheet has no input columns')
  }

  const filasInsumo = []
  recorrerMensual(filas, ({ fecha, fila }) => {
    for (const { columna, insumo } of columnas) {
      filasInsumo.push({
        fecha,
        insumoId: insumo.id,
        insumo: insumo.nombre,
        [campo]: numeroIsac(fila[columna]),
      })
    }
  })
  return { columnas: columnas.map(item => item.insumo), filas: filasInsumo }
}

export function parsearLibroIsac(buffer) {
  const libro = leerLibroIsac(buffer)
  const general = parsearCuadroGeneral(filasDeHoja(libro, HOJA_ISAC_GENERAL))
  const indices = parsearCuadroInsumos(
    filasDeHoja(libro, HOJA_INSUMOS_INDICE),
    'indice',
  )
  const yoy = parsearCuadroInsumos(
    filasDeHoja(libro, HOJA_INSUMOS_YOY),
    'variacionInteranual',
  )

  const yoyPorClave = new Map(
    yoy.filas.map(fila => [`${fila.fecha}|${fila.insumoId}`, fila]),
  )
  const insumos = indices.filas.map(fila => {
    const extra = yoyPorClave.get(`${fila.fecha}|${fila.insumoId}`)
    return {
      fecha: fila.fecha,
      insumoId: fila.insumoId,
      insumo: fila.insumo,
      indice: fila.indice,
      variacionInteranual: extra ? extra.variacionInteranual : null,
    }
  })

  if (!insumos.length) {
    throw new Error('ISAC insumos sheets produced no monthly rows')
  }

  const catalogo = []
  const vistos = new Set()
  for (const item of [...indices.columnas, ...yoy.columnas]) {
    if (vistos.has(item.id)) continue
    vistos.add(item.id)
    catalogo.push(item)
  }

  return { general, insumos, catalogo }
}
