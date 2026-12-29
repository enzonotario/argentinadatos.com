import { normalizarEtiqueta } from '@/elecciones/catalogo.js'
import { indicesColumnas, recorrerCsv } from '@/elecciones/parseo/parsearCsv.js'

function columna(encabezados, ...nombres) {
  const indice = encabezados.findIndex(item => nombres.includes(item))
  if (indice < 0) throw new Error(`Missing CSV column ${nombres[0]}`)
  return indice
}

function claveId(id) {
  const limpio = id.trim()
  return /^\d+$/.test(limpio) ? String(Number(limpio)) : limpio
}

function registrar(mapa, clave, color) {
  const previo = mapa.get(clave)
  if (previo === undefined) mapa.set(clave, color)
  else if (previo !== color) mapa.set(clave, null)
}

export function crearColores(porId = new Map(), porNombre = new Map()) {
  return {
    buscar(distrito, id, nombre) {
      return (
        porId.get(`${distrito}|${claveId(id)}`) ||
        porNombre.get(`${distrito}|${normalizarEtiqueta(nombre)}`) ||
        null
      )
    },
    nacional(id, nombre) {
      return (
        porNombre.get(`0|${normalizarEtiqueta(nombre)}`) ||
        porId.get(`0|${claveId(id)}`) ||
        null
      )
    },
  }
}

export async function parsearColores(flujo) {
  const porId = new Map()
  const porNombre = new Map()
  let c
  let malformadas = 0
  await recorrerCsv(flujo, {
    onEncabezado: encabezados => {
      c = {
        distrito: columna(encabezados, 'distrito_id'),
        id: columna(encabezados, 'agrupacion_id', 'idagrupacion'),
        nombre: columna(encabezados, 'agrupacion_nombre', 'agrupacion'),
        color: columna(encabezados, 'agrupacion_color', 'color'),
      }
    },
    onFila: celdas => {
      const color = celdas?.[c.color].trim().toLowerCase()
      const distrito = celdas?.[c.distrito].trim()
      if (!/^#[0-9a-f]{6}$/.test(color || '') || !/^\d+$/.test(distrito)) {
        malformadas++
        return
      }
      const d = Number(distrito)
      registrar(porId, `${d}|${claveId(celdas[c.id])}`, color)
      registrar(
        porNombre,
        `${d}|${normalizarEtiqueta(celdas[c.nombre])}`,
        color,
      )
    },
  })
  return { colores: crearColores(porId, porNombre), malformadas }
}

// Section names from the ambitos file, used when a result row leaves them blank.
export async function parsearAmbitos(flujo) {
  const nombres = new Map()
  let c
  await recorrerCsv(flujo, {
    onEncabezado: encabezados => {
      c = indicesColumnas(encabezados, [
        'distrito_id',
        'seccion_id',
        'seccion_nombre',
      ])
    },
    onFila: celdas => {
      if (!celdas) return
      const nombre = celdas[c.seccion_nombre].trim()
      if (!nombre) return
      const clave = `${Number(celdas[c.distrito_id])}|${Number(celdas[c.seccion_id])}`
      if (!nombres.has(clave)) nombres.set(clave, nombre)
    },
  })
  return nombres
}
