import {
  SERIES_GENERAL,
  TIPO_INDICE_SECTOR,
  TIPO_YOY_SECTOR,
} from '@/actividad/emae/catalogo.js'

function periodoDesdeFecha(fecha) {
  return String(fecha || '').replace('-', '')
}

function partesFecha(fecha) {
  const [anio, mes] = String(fecha || '')
    .split('-')
    .map(Number)
  return { anio, mes, periodo: periodoDesdeFecha(fecha) }
}

export function filasGeneralDesdeSeries(series) {
  const filas = []
  for (const item of series || []) {
    const { anio, mes, periodo } = partesFecha(item.fecha)
    for (const serie of SERIES_GENERAL) {
      if (serie.campo === 'variacionMensual') continue
      if (!(serie.campo in item)) continue
      filas.push({
        tipo_de_indicador_descripcion: serie.descripcion,
        tipo_de_indicador:
          serie.campo === 'variacionInteranual'
            ? 'Variación porcentual'
            : 'Índice base 2004=100',
        periodo,
        anio,
        mes,
        valor: item[serie.campo],
        observaciones: null,
      })
    }
  }
  return filas
}

export function filasSectoresDesdeSeries(series) {
  const filas = []
  for (const item of series || []) {
    const { anio, mes, periodo } = partesFecha(item.fecha)
    filas.push({
      anio,
      mes,
      codigo: item.sectorId,
      descripcion: item.sector,
      periodo,
      tipo_de_indicador: TIPO_INDICE_SECTOR,
      valor: item.indice,
      observaciones: null,
    })
    filas.push({
      anio,
      mes,
      codigo: item.sectorId,
      descripcion: item.sector,
      periodo,
      tipo_de_indicador: TIPO_YOY_SECTOR,
      valor: item.variacionInteranual,
      observaciones: null,
    })
  }
  return filas
}

function claveGeneral(fila) {
  return `${fila.tipo_de_indicador_descripcion}|${fila.periodo || `${fila.anio}${String(fila.mes).padStart(2, '0')}`}`
}

function claveSector(fila) {
  return `${fila.codigo}|${fila.periodo || `${fila.anio}${String(fila.mes).padStart(2, '0')}`}|${fila.tipo_de_indicador}`
}

export function completarFilas(primarias, respaldo, claveDe) {
  const porClave = new Map()
  for (const fila of respaldo || []) {
    porClave.set(claveDe(fila), fila)
  }
  const vistas = new Set()
  const resultado = []
  for (const fila of primarias || []) {
    const clave = claveDe(fila)
    vistas.add(clave)
    if (fila.valor == null && porClave.has(clave)) {
      const extra = porClave.get(clave)
      resultado.push({
        ...fila,
        valor: extra.valor,
        descripcion: fila.descripcion || extra.descripcion,
      })
    } else {
      resultado.push(fila)
    }
  }
  for (const fila of respaldo || []) {
    const clave = claveDe(fila)
    if (vistas.has(clave)) continue
    resultado.push(fila)
  }
  return resultado
}

export function completarFilasGeneral(primarias, respaldo) {
  return completarFilas(primarias, respaldo, claveGeneral)
}

export function completarFilasSectores(primarias, respaldo) {
  return completarFilas(primarias, respaldo, claveSector)
}

export function aplicarVariacionMensualDesest(general) {
  return (general || []).map((fila, indice, series) => {
    const previa = indice > 0 ? series[indice - 1] : null
    let variacionMensual = null
    if (
      previa &&
      Number.isFinite(fila.desestacionalizada) &&
      Number.isFinite(previa.desestacionalizada) &&
      previa.desestacionalizada !== 0
    ) {
      variacionMensual =
        (fila.desestacionalizada / previa.desestacionalizada - 1) * 100
    }
    return { ...fila, variacionMensual }
  })
}

export function seriesGeneralFaltantes(filas) {
  const presentes = new Set(
    (filas || []).map(fila => fila.tipo_de_indicador_descripcion),
  )
  return SERIES_GENERAL.filter(
    serie =>
      serie.campo !== 'variacionMensual' && !presentes.has(serie.descripcion),
  )
}
