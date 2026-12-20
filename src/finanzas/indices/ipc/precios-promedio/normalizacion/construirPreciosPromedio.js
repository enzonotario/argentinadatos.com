import { slugTexto } from '@/finanzas/indices/ipc/normalizacion/periodos.js'
import {
  ALIAS_PRODUCTO_GBA,
  FUENTE_PRECIOS_PROMEDIO,
  METODOLOGIA_PRECIOS_PROMEDIO,
  REGIONES_PRECIOS_PROMEDIO,
  RUBRO_POR_PRODUCTO,
} from '@/finanzas/indices/ipc/precios-promedio/catalogo.js'
import { claveCelda } from '@/finanzas/indices/ipc/precios-promedio/parseo/valores.js'

function idProductoRegional(nombre) {
  return slugTexto(nombre)
}

function idProductoGba(nombre, idsRegionales) {
  const alias = ALIAS_PRODUCTO_GBA[claveCelda(nombre)]
  if (alias) return alias
  const slug = slugTexto(nombre)
  if (idsRegionales.has(slug)) return slug
  return slug
}

function compararSeries(a, b) {
  const periodo = a.periodo.localeCompare(b.periodo)
  if (periodo !== 0) return periodo
  const region = a.regionId.localeCompare(b.regionId)
  if (region !== 0) return region
  return a.productoId.localeCompare(b.productoId)
}

export function construirPreciosPromedio(parseado, { actualizado } = {}) {
  const productos = new Map()
  const idsRegionales = new Set()

  for (const producto of parseado.regional.productos) {
    const id = idProductoRegional(producto.nombre)
    idsRegionales.add(id)
    productos.set(id, {
      id,
      nombre: producto.nombre,
      unidad: producto.unidad,
      rubro: RUBRO_POR_PRODUCTO[id] || null,
      regiones: REGIONES_PRECIOS_PROMEDIO.map(region => region.id),
    })
  }

  const seriesMap = new Map()

  for (const fila of parseado.regional.observaciones) {
    const productoId = idProductoRegional(fila.nombre)
    seriesMap.set(`${fila.periodo}|${fila.regionId}|${productoId}`, {
      periodo: fila.periodo,
      regionId: fila.regionId,
      productoId,
      precio: fila.precio,
    })
  }

  const periodosRegionalesGba = new Set(
    parseado.regional.observaciones
      .filter(fila => fila.regionId === 'gba')
      .map(fila => `${fila.periodo}|${idProductoRegional(fila.nombre)}`),
  )

  for (const producto of parseado.gba.productos) {
    const id = idProductoGba(producto.nombre, idsRegionales)
    if (!productos.has(id)) {
      productos.set(id, {
        id,
        nombre: producto.nombre,
        unidad: producto.unidad,
        rubro: RUBRO_POR_PRODUCTO[id] || null,
        regiones: ['gba'],
      })
    }
  }

  for (const fila of parseado.gba.observaciones) {
    const productoId = idProductoGba(fila.nombre, idsRegionales)
    if (
      idsRegionales.has(productoId) &&
      periodosRegionalesGba.has(`${fila.periodo}|${productoId}`)
    ) {
      continue
    }
    seriesMap.set(`${fila.periodo}|gba|${productoId}`, {
      periodo: fila.periodo,
      regionId: 'gba',
      productoId,
      precio: fila.precio,
    })
  }

  const series = [...seriesMap.values()].sort(compararSeries)
  if (!series.length) {
    throw new Error('Average price normalization produced no rows')
  }

  const ultimoPeriodo = series.at(-1).periodo
  const catalogo = [...productos.values()].sort((a, b) =>
    a.id.localeCompare(b.id),
  )

  return {
    resumen: {
      fuente: FUENTE_PRECIOS_PROMEDIO,
      actualizado: actualizado || new Date().toISOString().slice(0, 10),
      metodologia: METODOLOGIA_PRECIOS_PROMEDIO,
      regiones: REGIONES_PRECIOS_PROMEDIO.map(({ id, nombre }) => ({
        id,
        nombre,
      })),
      productos: catalogo,
      ultimo: { periodo: ultimoPeriodo },
    },
    series,
  }
}
