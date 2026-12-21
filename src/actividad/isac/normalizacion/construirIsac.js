import {
  ANIO_BASE_ISAC,
  FUENTE_ISAC,
  INSUMOS_ISAC,
  METODOLOGIA_ISAC,
} from '@/actividad/isac/catalogo.js'
import { fechaActualizado } from '@/actividad/emae/normalizacion/periodos.js'

function catalogoPublico(items) {
  const porId = new Map(INSUMOS_ISAC.map(item => [item.id, item]))
  const vistos = new Set()
  const catalogo = []

  for (const item of items || []) {
    if (!item?.id || vistos.has(item.id)) continue
    vistos.add(item.id)
    const conocido = porId.get(item.id)
    catalogo.push({
      id: item.id,
      nombre: conocido?.nombre || item.nombre,
      nombreCorto: conocido?.nombreCorto || item.nombreCorto || item.nombre,
    })
  }

  for (const item of INSUMOS_ISAC) {
    if (vistos.has(item.id)) continue
    if (!(items || []).length) {
      catalogo.push({
        id: item.id,
        nombre: item.nombre,
        nombreCorto: item.nombreCorto,
      })
    }
  }

  return catalogo
}

export function construirIsac(parseado, { actualizado } = {}) {
  const series = [...(parseado?.general || [])].sort((a, b) =>
    a.fecha.localeCompare(b.fecha),
  )
  const insumos = [...(parseado?.insumos || [])].sort((a, b) => {
    const fecha = a.fecha.localeCompare(b.fecha)
    if (fecha !== 0) return fecha
    return a.insumoId.localeCompare(b.insumoId, 'es')
  })
  const catalogo = catalogoPublico(parseado?.catalogo)
  const ultimoMes = series.at(-1)?.fecha || null

  return {
    series,
    insumos,
    meta: {
      fuente: FUENTE_ISAC,
      actualizado: actualizado || fechaActualizado(),
      anioBase: ANIO_BASE_ISAC,
      ultimoMes,
      metodologia: METODOLOGIA_ISAC,
      insumos: catalogo,
    },
  }
}
