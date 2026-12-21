import {
  ANIO_BASE_ICC,
  FUENTE_ICC,
  METODOLOGIA_ICC,
  NIVEL_ICC,
  PERIODO_BASE_ICC,
  TIPO_INDICE,
  TIPO_MOM,
  TIPO_YOY,
  idAperturaIcc,
  nombreCortoIcc,
  parentAperturaIcc,
} from '@/finanzas/indices/icc/catalogo.js'
import {
  fechaActualizado,
  periodoMensual,
  valorPublicado,
} from '@/actividad/emae/normalizacion/periodos.js'

function mesAnterior(fecha) {
  const anio = Number(fecha.slice(0, 4))
  const mes = Number(fecha.slice(5, 7))
  if (mes === 1) return `${anio - 1}-12`
  return `${anio}-${String(mes - 1).padStart(2, '0')}`
}

function mesAnteriorAnio(fecha) {
  return `${Number(fecha.slice(0, 4)) - 1}${fecha.slice(4)}`
}

function variacionPorcentual(actual, anterior) {
  if (
    !Number.isFinite(actual) ||
    !Number.isFinite(anterior) ||
    anterior === 0
  ) {
    return null
  }
  return (actual / anterior - 1) * 100
}

function completarVariaciones(item, indicePorClave) {
  if (item.variacionMensual == null) {
    const previo = indicePorClave.get(
      `${mesAnterior(item.fecha)}|${item.aperturaId}`,
    )
    item.variacionMensual = variacionPorcentual(item.valor, previo)
  }
  if (item.variacionInteranual == null) {
    const previo = indicePorClave.get(
      `${mesAnteriorAnio(item.fecha)}|${item.aperturaId}`,
    )
    item.variacionInteranual = variacionPorcentual(item.valor, previo)
  }
}

function ordenFila(a, b) {
  const fecha = a.fecha.localeCompare(b.fecha)
  if (fecha !== 0) return fecha
  return a.aperturaId.localeCompare(b.aperturaId, 'es')
}

export function construirIcc(filas, { actualizado } = {}) {
  const series = new Map()
  const catalogo = new Map()

  for (const fila of filas || []) {
    const aperturaId = idAperturaIcc(fila)
    const nivel = NIVEL_ICC[fila.nivel]
    if (!aperturaId || !nivel) continue
    if (
      fila.tipo_de_indicador !== TIPO_INDICE &&
      fila.tipo_de_indicador !== TIPO_MOM &&
      fila.tipo_de_indicador !== TIPO_YOY
    ) {
      continue
    }

    const fecha = periodoMensual(fila)
    const clave = `${fecha}|${aperturaId}`
    if (!series.has(clave)) {
      series.set(clave, {
        fecha,
        aperturaId,
        apertura: String(fila.descripcion || aperturaId)
          .replace(/\s+/g, ' ')
          .trim(),
        nivel,
        parentId: parentAperturaIcc(fila),
        valor: null,
        variacionMensual: null,
        variacionInteranual: null,
      })
    }

    const item = series.get(clave)
    if (fila.descripcion) {
      item.apertura = String(fila.descripcion).replace(/\s+/g, ' ').trim()
    }
    if (fila.tipo_de_indicador === TIPO_INDICE) {
      item.valor = valorPublicado(fila.valor)
    } else if (fila.tipo_de_indicador === TIPO_MOM) {
      item.variacionMensual = valorPublicado(fila.valor)
    } else {
      item.variacionInteranual = valorPublicado(fila.valor)
    }

    if (!catalogo.has(aperturaId)) {
      catalogo.set(aperturaId, {
        id: aperturaId,
        nombre: item.apertura,
        nombreCorto: nombreCortoIcc(item.apertura),
        nivel,
        parentId: item.parentId,
      })
    }
  }

  const indicePorClave = new Map()
  for (const item of series.values()) {
    indicePorClave.set(`${item.fecha}|${item.aperturaId}`, item.valor)
  }
  for (const item of series.values()) {
    completarVariaciones(item, indicePorClave)
  }

  const publicado = [...series.values()]
    .map(item => ({
      fecha: item.fecha,
      aperturaId: item.aperturaId,
      apertura: item.apertura,
      nivel: item.nivel,
      parentId: item.parentId,
      valor: item.valor,
      variacionMensual: item.variacionMensual,
      variacionInteranual: item.variacionInteranual,
    }))
    .sort(ordenFila)

  const ultimoMes = publicado.at(-1)?.fecha || null

  return {
    series: publicado,
    meta: {
      fuente: FUENTE_ICC,
      actualizado: actualizado || fechaActualizado(),
      periodoBase: PERIODO_BASE_ICC,
      anioBase: ANIO_BASE_ICC,
      ultimoMes,
      metodologia: METODOLOGIA_ICC,
      catalogo: [...catalogo.values()].sort((a, b) =>
        a.id.localeCompare(b.id, 'es'),
      ),
    },
  }
}
