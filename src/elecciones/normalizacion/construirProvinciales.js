import {
  CAMPOS_VOTOS,
  CONSULTADO,
  normalizarEtiqueta,
} from '@/elecciones/catalogo.js'
import {
  porcentaje,
  sobreResultados,
} from '@/elecciones/normalizacion/construirResultados.js'
import { PROVINCIALES_2023 } from '@/elecciones/provinciales2023.js'

const CAMPOS_AREA = [
  'electores',
  'mesas',
  'mesasEscrutadas',
  'votantes',
  'participacion',
  ...CAMPOS_VOTOS,
]

export const TOLERANCIA_PORCENTAJE = 0.02

const sumar = items => items.reduce((suma, item) => suma + item.votos, 0)

// Sources without official ids get a slug derived from the printed name.
function idAgrupacion(agrupacion) {
  if (agrupacion.id) return agrupacion.id
  return normalizarEtiqueta(agrupacion.nombre)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function positivosDe(area, agrupaciones) {
  return area.votosPositivos ?? sumar(agrupaciones)
}

// Base used by a source for its own printed percentages.
function baseImpresa(eleccion) {
  const { area, agrupaciones } = eleccion
  const positivos = positivosDe(area, agrupaciones)
  switch (eleccion.baseImpresa) {
    case 'votos-totales':
      return area.votantes
    case 'votos-categoria':
      return totalVotos(area, agrupaciones)
    case 'votos-validos':
      return positivos + area.votosEnBlanco
    default:
      return positivos
  }
}

function totalVotos(area, agrupaciones) {
  return CAMPOS_VOTOS.reduce(
    (suma, campo) =>
      suma +
      (campo === 'votosPositivos'
        ? positivosDe(area, agrupaciones)
        : (area[campo] ?? 0)),
    0,
  )
}

function conCandidato(candidato) {
  return candidato ? { candidato } : {}
}

const ordenar = items => [...items].sort((x, y) => y.votos - x.votos)

// General elections always use positive votes as the percentage base.
function materializar(area, agrupaciones) {
  const salida = {}
  for (const campo of CAMPOS_AREA) salida[campo] = area[campo] ?? null
  const total = positivosDe(area, agrupaciones)
  salida.porcentajeEnBlanco = null

  salida.agrupaciones = ordenar(agrupaciones).map(agrupacion => ({
    id: idAgrupacion(agrupacion),
    nombre: agrupacion.nombre,
    ...conCandidato(agrupacion.candidato),
    color: agrupacion.color ?? null,
    votos: agrupacion.votos,
    porcentaje: porcentaje(agrupacion.votos, total),
    listas: ordenar(agrupacion.listas ?? []).map(lista => ({
      numero: lista.numero ?? null,
      nombre: lista.nombre,
      ...conCandidato(lista.candidato),
      votos: lista.votos,
      porcentaje: porcentaje(lista.votos, total),
    })),
  }))
  return salida
}

function areasDepartamento(eleccion) {
  return eleccion.departamentos.map(departamento => ({
    ...departamento,
    agrupaciones: eleccion.agrupaciones.map((agrupacion, i) => ({
      ...agrupacion,
      votos: departamento.votos[i],
      listas: [],
    })),
  }))
}

// Lists every printed total or percentage that disagrees with the votes.
export function discrepanciasProvinciales(eleccion) {
  const { area, agrupaciones } = eleccion
  const salida = []
  const positivos = positivosDe(area, agrupaciones)
  const suma = sumar(agrupaciones)
  if (suma !== positivos) {
    salida.push({ tipo: 'positivos', impreso: positivos, calculado: suma })
  }
  if (area.votantes != null) {
    const total = totalVotos(area, agrupaciones)
    if (total !== area.votantes) {
      salida.push({
        tipo: 'votantes',
        impreso: area.votantes,
        calculado: total,
      })
    }
  }

  const impresa = baseImpresa(eleccion)
  const revisar = item => {
    if (item.impreso == null) return
    const calculado = porcentaje(item.votos, positivos)
    if (Math.abs(calculado - item.impreso) > TOLERANCIA_PORCENTAJE + 1e-9) {
      salida.push({
        tipo: 'porcentaje',
        nombre: item.nombre,
        impreso: item.impreso,
        calculado,
        sobreBaseImpresa: porcentaje(item.votos, impresa),
      })
    }
  }
  for (const agrupacion of agrupaciones) {
    revisar(agrupacion)
    if (!agrupacion.listas?.length) continue
    const listas = sumar(agrupacion.listas)
    if (listas !== agrupacion.votos) {
      salida.push({
        tipo: 'listas',
        nombre: agrupacion.nombre,
        impreso: agrupacion.votos,
        calculado: listas,
      })
    }
    agrupacion.listas.forEach(revisar)
  }
  return salida
}

export function verificarProvinciales(eleccion) {
  const ids = eleccion.agrupaciones.map(idAgrupacion)
  if (new Set(ids).size !== ids.length) {
    throw new Error(`${eleccion.id}: duplicate agrupacion ids`)
  }
  if (!eleccion.departamentos.length) return
  const partes = areasDepartamento(eleccion)
  for (const campo of CAMPOS_AREA) {
    if (campo === 'participacion' || eleccion.area[campo] == null) continue
    if (partes.every(parte => parte.area[campo] == null)) continue
    const suma = partes.reduce((total, parte) => total + parte.area[campo], 0)
    if (suma !== eleccion.area[campo]) {
      throw new Error(
        `${eleccion.id}: department ${campo} ${suma} != ${eleccion.area[campo]}`,
      )
    }
  }
  eleccion.agrupaciones.forEach((agrupacion, i) => {
    const suma = partes.reduce((total, parte) => total + parte.votos[i], 0)
    if (suma !== agrupacion.votos) {
      throw new Error(
        `${eleccion.id}: department votes for ${agrupacion.nombre}`,
      )
    }
  })
}

export function construirProvincial(eleccion) {
  verificarProvinciales(eleccion)
  const { provincia } = eleccion
  const sobre = {
    ...sobreResultados({
      eleccionId: eleccion.id,
      cargo: 'gobernador',
      tipo: 'general',
      provinciaId: provincia.id,
      recuento: eleccion.recuento,
      fuente: eleccion.fuente,
      actualizado: CONSULTADO,
    }),
    licencia: eleccion.licencia,
  }
  return {
    eleccionId: eleccion.id,
    cargo: 'gobernador',
    provincias: {
      ...sobre,
      nacional: null,
      resultados: [
        {
          provinciaId: provincia.id,
          provinciaNombre: provincia.nombre,
          ...materializar(eleccion.area, eleccion.agrupaciones),
        },
      ],
    },
    departamentos: {
      ...sobre,
      fuente: eleccion.fuenteDepartamentos ?? sobre.fuente,
      resultados: areasDepartamento(eleccion).map(departamento => ({
        departamentoId: departamento.id,
        departamentoNombre: departamento.nombre,
        provinciaId: provincia.id,
        secciones: [],
        ...materializar(departamento.area, departamento.agrupaciones),
      })),
    },
  }
}

export function resultadosProvinciales2023() {
  return PROVINCIALES_2023.filter(item => item.agrupaciones).map(
    construirProvincial,
  )
}
