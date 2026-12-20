import {
  FUENTE_MERCADO,
  FUENTE_POBREZA,
  METODOLOGIA_MERCADO,
  METODOLOGIA_POBREZA,
} from '@/eph/catalogo.js'
import {
  metadatosArea,
  ordenarAreas,
  resolverArea,
} from '@/eph/normalizacion/areas.js'
import {
  clavePeriodoMercado,
  clavePeriodoPobreza,
  fechaActualizado,
  periodoMercado,
  periodoPobreza,
  tasa,
} from '@/eph/normalizacion/periodos.js'

function agruparPorArea(filas) {
  const grupos = new Map()
  for (const fila of filas || []) {
    if (!fila?.area_geografica_nom && fila?.area_geografica_cod == null) {
      continue
    }
    const area = resolverArea(fila)
    if (!grupos.has(area.id)) {
      grupos.set(area.id, { area, filas: [] })
    }
    grupos.get(area.id).filas.push(fila)
  }
  return grupos
}

function ultimoPorClave(filas, clave) {
  return [...filas].sort((a, b) => clave(a) - clave(b)).at(-1)
}

export function construirPobreza(filas, { actualizado } = {}) {
  const grupos = agruparPorArea(filas)
  const series = []
  const aglomerados = []

  for (const { area, filas: filasArea } of grupos.values()) {
    const ordenadas = [...filasArea].sort(
      (a, b) => clavePeriodoPobreza(a) - clavePeriodoPobreza(b),
    )

    for (const fila of ordenadas) {
      series.push({
        aglomeradoId: area.id,
        periodo: periodoPobreza(fila),
        anio: Number(fila.anio),
        semestre: Number(fila.semestre),
        pobrezaPersonas: tasa(fila.tasa_pobreza_personas),
        pobrezaHogares: tasa(fila.tasa_pobreza_hogares),
        indigenciaPersonas: tasa(fila.tasa_indigencia_personas),
        indigenciaHogares: tasa(fila.tasa_indigencia_hogares),
      })
    }

    const ultimo = ultimoPorClave(ordenadas, clavePeriodoPobreza)
    aglomerados.push({
      ...metadatosArea(area),
      ultimo: {
        periodo: periodoPobreza(ultimo),
        pobrezaPersonas: tasa(ultimo.tasa_pobreza_personas),
        pobrezaHogares: tasa(ultimo.tasa_pobreza_hogares),
        indigenciaPersonas: tasa(ultimo.tasa_indigencia_personas),
        indigenciaHogares: tasa(ultimo.tasa_indigencia_hogares),
      },
    })
  }

  series.sort((a, b) => {
    const id = a.aglomeradoId.localeCompare(b.aglomeradoId)
    if (id !== 0) return id
    return a.periodo.localeCompare(b.periodo)
  })
  aglomerados.sort(ordenarAreas)

  return {
    resumen: {
      fuente: FUENTE_POBREZA,
      metodologia: METODOLOGIA_POBREZA,
      actualizado: actualizado || fechaActualizado(),
      aglomerados,
    },
    series,
  }
}

export function construirMercado(filas, { actualizado } = {}) {
  const grupos = agruparPorArea(filas)
  const series = []
  const aglomerados = []

  for (const { area, filas: filasArea } of grupos.values()) {
    const ordenadas = [...filasArea].sort(
      (a, b) => clavePeriodoMercado(a) - clavePeriodoMercado(b),
    )

    for (const fila of ordenadas) {
      series.push({
        aglomeradoId: area.id,
        periodo: periodoMercado(fila),
        anio: Number(fila.anio),
        trimestre: Number(fila.trimestre),
        actividad: tasa(fila.tasa_de_actividad),
        empleo: tasa(fila.tasa_de_empleo),
        empleoFormal: tasa(fila.tasa_de_empleo_formal),
        empleoInformal: tasa(fila.tasa_de_empleo_informal),
        desocupacion: tasa(fila.tasa_de_desocupacion),
        subocupacion: tasa(fila.tasa_de_subocupacion),
      })
    }

    const ultimo = ultimoPorClave(ordenadas, clavePeriodoMercado)
    aglomerados.push({
      ...metadatosArea(area),
      ultimo: {
        periodo: periodoMercado(ultimo),
        actividad: tasa(ultimo.tasa_de_actividad),
        empleo: tasa(ultimo.tasa_de_empleo),
        desocupacion: tasa(ultimo.tasa_de_desocupacion),
        empleoInformal: tasa(ultimo.tasa_de_empleo_informal),
        subocupacion: tasa(ultimo.tasa_de_subocupacion),
      },
    })
  }

  series.sort((a, b) => {
    const id = a.aglomeradoId.localeCompare(b.aglomeradoId)
    if (id !== 0) return id
    return a.periodo.localeCompare(b.periodo)
  })
  aglomerados.sort(ordenarAreas)

  return {
    resumen: {
      fuente: FUENTE_MERCADO,
      metodologia: METODOLOGIA_MERCADO,
      actualizado: actualizado || fechaActualizado(),
      aglomerados,
    },
    series,
  }
}

export function aglomeradosSinMapeo(aglomerados) {
  return (aglomerados || [])
    .filter(
      area =>
        area.tipo === 'aglomerado' &&
        (!area.departamentos || area.departamentos.length === 0),
    )
    .map(area => area.id)
}
