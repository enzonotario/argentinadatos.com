import {
  ANIO_BASE_SIPM,
  FUENTE_SIPM,
  INDICE_POR_FUENTE,
  INDICES_SIPM,
  ID_APERTURA_URL_SAFE,
  MESES_APERTURAS_RECIENTES,
  METODOLOGIA_SIPM,
  NIVEL_SIPM,
  PERIODO_BASE_SIPM,
  TIPO_INDICE,
  TIPO_MOM,
  TIPO_YOY,
  idAperturaSipm,
  nombreCortoSipm,
  parentAperturaSipm,
} from '@/finanzas/indices/sipm/catalogo.js'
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

function claveSerie(fecha, indice, aperturaId) {
  return `${fecha}|${indice}|${aperturaId}`
}

function gruposPorIndice(filas) {
  const mapa = new Map()
  for (const fila of filas || []) {
    if (fila.nivel !== 'Grupo') continue
    const indice = INDICE_POR_FUENTE.get(fila.indicador)?.id
    if (!indice) continue
    if (!mapa.has(indice)) mapa.set(indice, new Set())
    mapa.get(indice).add(String(fila.codigo_apertura || '').trim())
  }
  return mapa
}

function completarVariaciones(item, indicePorClave) {
  if (item.variacionMensual == null) {
    const previo = indicePorClave.get(
      claveSerie(mesAnterior(item.fecha), item.indice, item.aperturaId),
    )
    item.variacionMensual = variacionPorcentual(item.valor, previo)
  }
  if (item.variacionInteranual == null) {
    const previo = indicePorClave.get(
      claveSerie(mesAnteriorAnio(item.fecha), item.indice, item.aperturaId),
    )
    item.variacionInteranual = variacionPorcentual(item.valor, previo)
  }
}

function ordenGeneral(a, b) {
  const fecha = a.fecha.localeCompare(b.fecha)
  if (fecha !== 0) return fecha
  return a.indice.localeCompare(b.indice)
}

function ordenApertura(a, b) {
  const fecha = a.fecha.localeCompare(b.fecha)
  if (fecha !== 0) return fecha
  const indice = a.indice.localeCompare(b.indice)
  if (indice !== 0) return indice
  return a.aperturaId.localeCompare(b.aperturaId, 'es')
}

export function construirSipm(filas, { actualizado } = {}) {
  const grupos = gruposPorIndice(filas)
  const series = new Map()
  const catalogo = new Map()

  for (const fila of filas || []) {
    const metaIndice = INDICE_POR_FUENTE.get(fila.indicador)
    if (!metaIndice) continue
    const aperturaId = idAperturaSipm(fila.nivel, fila.codigo_apertura)
    const nivel = NIVEL_SIPM[fila.nivel]
    if (!aperturaId || !nivel) continue
    if (
      fila.tipo_de_indicador !== TIPO_INDICE &&
      fila.tipo_de_indicador !== TIPO_MOM &&
      fila.tipo_de_indicador !== TIPO_YOY
    ) {
      continue
    }

    const fecha = periodoMensual(fila)
    const clave = claveSerie(fecha, metaIndice.id, aperturaId)
    if (!series.has(clave)) {
      series.set(clave, {
        fecha,
        indice: metaIndice.id,
        aperturaId,
        apertura: String(fila.descripcion || aperturaId)
          .replace(/\s+/g, ' ')
          .trim(),
        nivel,
        parentId: parentAperturaSipm(
          fila.nivel,
          fila.codigo_apertura,
          grupos.get(metaIndice.id),
        ),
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
        nombreCorto: nombreCortoSipm(item.apertura),
        nivel,
        parentId: item.parentId,
      })
    }
  }

  const indicePorClave = new Map()
  for (const item of series.values()) {
    indicePorClave.set(
      claveSerie(item.fecha, item.indice, item.aperturaId),
      item.valor,
    )
  }
  for (const item of series.values()) {
    completarVariaciones(item, indicePorClave)
  }

  const todas = [...series.values()]
  const general = todas
    .filter(item => item.aperturaId === 'nivel-general')
    .map(item => ({
      fecha: item.fecha,
      indice: item.indice,
      valor: item.valor,
      variacionMensual: item.variacionMensual,
      variacionInteranual: item.variacionInteranual,
    }))
    .sort(ordenGeneral)

  const aperturas = todas
    .filter(item => item.aperturaId !== 'nivel-general')
    .map(item => ({
      fecha: item.fecha,
      indice: item.indice,
      aperturaId: item.aperturaId,
      apertura: item.apertura,
      nivel: item.nivel,
      parentId: item.parentId,
      valor: item.valor,
      variacionMensual: item.variacionMensual,
      variacionInteranual: item.variacionInteranual,
    }))
    .sort(ordenApertura)

  const ultimoMes = general.at(-1)?.fecha || null
  const catalogoPublico = [...catalogo.values()].sort((a, b) =>
    a.id.localeCompare(b.id, 'es'),
  )
  for (const item of catalogoPublico) {
    if (!ID_APERTURA_URL_SAFE.test(item.id)) {
      throw new Error(`SIPM aperturaId is not URL-safe: ${item.id}`)
    }
  }

  return {
    general,
    aperturas,
    recientes: aperturasRecientes(aperturas),
    porApertura: seriesPorApertura(aperturas),
    meta: {
      fuente: FUENTE_SIPM,
      actualizado: actualizado || fechaActualizado(),
      periodoBase: PERIODO_BASE_SIPM,
      anioBase: ANIO_BASE_SIPM,
      ultimoMes,
      metodologia: METODOLOGIA_SIPM,
      indices: INDICES_SIPM.map(item => ({
        id: item.id,
        nombre: item.nombre,
        nombreCorto: item.nombreCorto,
      })),
      catalogo: catalogoPublico,
    },
  }
}

export function aperturasRecientes(
  aperturas,
  meses = MESES_APERTURAS_RECIENTES,
) {
  const fechas = [...new Set((aperturas || []).map(fila => fila.fecha))].sort()
  const recientes = new Set(fechas.slice(-meses))
  return (aperturas || []).filter(fila => recientes.has(fila.fecha))
}

export function seriesPorApertura(aperturas) {
  const mapa = new Map()
  for (const fila of aperturas || []) {
    if (!ID_APERTURA_URL_SAFE.test(fila.aperturaId)) {
      throw new Error(`SIPM aperturaId is not URL-safe: ${fila.aperturaId}`)
    }
    if (fila.aperturaId === 'recientes') {
      throw new Error('SIPM aperturaId recientes is reserved')
    }
    if (!mapa.has(fila.aperturaId)) mapa.set(fila.aperturaId, [])
    mapa.get(fila.aperturaId).push({
      fecha: fila.fecha,
      indice: fila.indice,
      valor: fila.valor,
      variacionMensual: fila.variacionMensual,
      variacionInteranual: fila.variacionInteranual,
    })
  }
  for (const serie of mapa.values()) {
    serie.sort((a, b) => {
      const fecha = a.fecha.localeCompare(b.fecha)
      if (fecha !== 0) return fecha
      return a.indice.localeCompare(b.indice)
    })
  }
  return mapa
}
