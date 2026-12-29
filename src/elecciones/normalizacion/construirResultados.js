import {
  CAMPOS_VOTOS,
  LICENCIA_DINE,
  basePorcentaje,
  idEleccion,
  nombreCargo,
  provinciaPorDistrito,
} from '@/elecciones/catalogo.js'
import { departamentoDeSeccion } from '@/elecciones/normalizacion/seccionesDepartamentos.js'
import {
  crearArea,
  sumarAgrupacion,
} from '@/elecciones/parseo/parsearResultados.js'

export function porcentaje(parte, total) {
  if (!total) return 0
  return Math.round((parte / total) * 10000) / 100
}

function combinar(destino, origen) {
  destino.mesas += origen.mesas
  destino.mesasEscrutadas += origen.mesasEscrutadas
  destino.electores += origen.electores
  for (const campo of CAMPOS_VOTOS) destino[campo] += origen[campo]
  for (const agrupacion of origen.agrupaciones.values()) {
    sumarAgrupacion(destino, agrupacion.id, agrupacion.nombre, agrupacion.votos)
    const acumulada = destino.agrupaciones.get(agrupacion.id)
    for (const lista of agrupacion.listas.values()) {
      const previa = acumulada.listas.get(lista.numero)
      if (previa) previa.votos += lista.votos
      else acumulada.listas.set(lista.numero, { ...lista })
    }
  }
  return destino
}

function porVotos(a, b) {
  return (
    b.votos - a.votos ||
    String(a.id ?? a.numero).localeCompare(String(b.id ?? b.numero))
  )
}

export function materializarArea(area, base, colorDe) {
  const votantes = CAMPOS_VOTOS.reduce((suma, campo) => suma + area[campo], 0)
  const total =
    base === 'votos-validos'
      ? area.votosPositivos + area.votosEnBlanco
      : area.votosPositivos

  const salida = {
    electores: area.electores,
    mesas: area.mesas,
    mesasEscrutadas: area.mesasEscrutadas,
    votantes,
    participacion: porcentaje(votantes, area.electores),
  }
  for (const campo of CAMPOS_VOTOS) salida[campo] = area[campo]
  salida.porcentajeEnBlanco =
    base === 'votos-validos' ? porcentaje(area.votosEnBlanco, total) : null
  salida.agrupaciones = [...area.agrupaciones.values()]
    .map(agrupacion => ({
      id: agrupacion.id,
      nombre: agrupacion.nombre,
      color: colorDe(agrupacion),
      votos: agrupacion.votos,
      porcentaje: porcentaje(agrupacion.votos, total),
      listas: [...agrupacion.listas.values()]
        .map(lista => ({
          numero: lista.numero,
          nombre: lista.nombre,
          votos: lista.votos,
          porcentaje: porcentaje(lista.votos, total),
        }))
        .sort(porVotos),
    }))
    .sort(porVotos)
  return salida
}

export function sobreResultados({
  eleccionId,
  cargo,
  tipo,
  provinciaId = null,
  recuento = null,
  fuente = null,
  actualizado = null,
}) {
  return {
    eleccionId,
    cargo,
    cargoNombre: nombreCargo(cargo, provinciaId),
    recuento,
    basePorcentaje: basePorcentaje(tipo),
    fuente,
    licencia: fuente ? LICENCIA_DINE : null,
    actualizado,
  }
}

export function resultadosVacios(datos) {
  const sobre = sobreResultados(datos)
  return {
    provincias: { ...sobre, nacional: null, resultados: [] },
    departamentos: { ...sobre, resultados: [] },
  }
}

function construirCargo(origen, cargo, distritos, contexto) {
  const { colores, ambitos, departamentosGeo, actualizado } = contexto
  const base = basePorcentaje(origen.tipo)
  const fuente = {
    nombre: 'Dirección Nacional Electoral',
    url: origen.url,
    consultado: actualizado,
  }

  const nacional = crearArea()
  const provincias = []
  const departamentos = []
  const sinMapeo = []
  const coloresNacionales = new Map()

  const ordenados = [...distritos.entries()].sort(([a], [b]) => a - b)
  for (const [distrito, secciones] of ordenados) {
    const provincia = provinciaPorDistrito(distrito)
    const colorDe = agrupacion =>
      colores.buscar(distrito, agrupacion.id, agrupacion.nombre)

    const areaProvincia = crearArea()
    const grupos = new Map()
    for (const seccion of [...secciones.values()].sort(
      (a, b) => a.seccion - b.seccion,
    )) {
      combinar(areaProvincia, seccion)
      const candidato = departamentoDeSeccion(
        distrito,
        seccion.seccion,
        origen.anio,
      )
      const geo = candidato ? departamentosGeo.get(candidato) : null
      const nombreSeccion =
        seccion.seccionNombre ||
        ambitos.get(`${distrito}|${seccion.seccion}`) ||
        null
      if (!geo) {
        sinMapeo.push({
          cargo,
          distrito,
          seccion: seccion.seccion,
          nombre: nombreSeccion,
        })
      }
      const clave = geo ? geo.id : `seccion-${seccion.seccion}`
      let grupo = grupos.get(clave)
      if (!grupo) {
        grupo = {
          departamentoId: geo ? geo.id : null,
          departamentoNombre: geo ? geo.nombre : nombreSeccion,
          provinciaId: provincia.id,
          secciones: [],
          area: crearArea(),
        }
        grupos.set(clave, grupo)
      }
      grupo.secciones.push(seccion.seccion)
      combinar(grupo.area, seccion)
    }

    for (const { area, ...datos } of [...grupos.values()].sort((a, b) =>
      String(a.departamentoId ?? 'z').localeCompare(
        String(b.departamentoId ?? 'z'),
      ),
    )) {
      departamentos.push({ ...datos, ...materializarArea(area, base, colorDe) })
    }

    provincias.push({
      provinciaId: provincia.id,
      provinciaNombre: provincia.nombre,
      ...materializarArea(areaProvincia, base, colorDe),
    })

    if (cargo === 'presidente') {
      combinar(nacional, areaProvincia)
      for (const agrupacion of areaProvincia.agrupaciones.values()) {
        const color = colorDe(agrupacion)
        if (!color) continue
        const vistos = coloresNacionales.get(agrupacion.id) ?? new Set()
        vistos.add(color)
        coloresNacionales.set(agrupacion.id, vistos)
      }
    }
  }

  const colorNacional = agrupacion => {
    const vistos = coloresNacionales.get(agrupacion.id)
    if (vistos?.size === 1) return [...vistos][0]
    return colores.nacional(agrupacion.id, agrupacion.nombre)
  }

  const provinciaId = cargo === 'gobernador' ? provincias[0].provinciaId : null
  const eleccionId =
    cargo === 'gobernador'
      ? idEleccion(
          origen.anio,
          provinciaPorDistrito(ordenados[0][0]).slug,
          origen.tipo,
        )
      : origen.id
  const sobre = sobreResultados({
    eleccionId,
    cargo,
    tipo: origen.tipo,
    provinciaId,
    recuento: origen.recuento,
    fuente,
    actualizado,
  })

  return {
    eleccionId,
    cargo,
    sinMapeo,
    provincias: {
      ...sobre,
      nacional:
        cargo === 'presidente'
          ? materializarArea(nacional, base, colorNacional)
          : null,
      resultados: provincias,
    },
    departamentos: { ...sobre, resultados: departamentos },
  }
}

export function construirResultados(origen, extraido, contexto) {
  const completo = {
    ...contexto,
    colores: extraido.colores,
    ambitos: extraido.ambitos,
  }
  const salida = []
  for (const [cargo, distritos] of extraido.cargos) {
    if (cargo === 'gobernador') {
      for (const [distrito, secciones] of distritos) {
        salida.push(
          construirCargo(
            origen,
            cargo,
            new Map([[distrito, secciones]]),
            completo,
          ),
        )
      }
    } else {
      salida.push(construirCargo(origen, cargo, distritos, completo))
    }
  }
  return salida
}

const CAMPOS_SUMA = [
  'electores',
  'mesas',
  'mesasEscrutadas',
  'votantes',
  ...CAMPOS_VOTOS,
]

function verificarSuma(total, partes, etiqueta) {
  for (const campo of CAMPOS_SUMA) {
    const suma = partes.reduce(
      (acumulado, parte) => acumulado + parte[campo],
      0,
    )
    if (suma !== total[campo]) {
      throw new Error(`${etiqueta}: ${campo} ${total[campo]} != ${suma}`)
    }
  }
  const votos = new Map()
  for (const parte of partes) {
    for (const agrupacion of parte.agrupaciones) {
      votos.set(
        agrupacion.id,
        (votos.get(agrupacion.id) || 0) + agrupacion.votos,
      )
    }
  }
  for (const agrupacion of total.agrupaciones) {
    if (votos.get(agrupacion.id) !== agrupacion.votos) {
      throw new Error(
        `${etiqueta}: agrupacion ${agrupacion.id} does not add up`,
      )
    }
  }
}

function verificarArea(area, etiqueta) {
  const positivos = area.agrupaciones.reduce(
    (suma, item) => suma + item.votos,
    0,
  )
  if (positivos !== area.votosPositivos) {
    throw new Error(`${etiqueta}: positive votes do not match agrupaciones`)
  }
  if (!area.votosPositivos) return
  const suma =
    area.agrupaciones.reduce(
      (acumulado, item) => acumulado + item.porcentaje,
      0,
    ) + (area.porcentajeEnBlanco ?? 0)
  const tolerancia = 0.01 * (area.agrupaciones.length + 1) + 0.05
  if (Math.abs(suma - 100) > tolerancia) {
    throw new Error(`${etiqueta}: percentages add up to ${suma}`)
  }
}

export function verificarResultados({ provincias, departamentos }) {
  const etiqueta = `${provincias.eleccionId}/${provincias.cargo}`
  if (provincias.nacional) {
    verificarSuma(provincias.nacional, provincias.resultados, etiqueta)
    verificarArea(provincias.nacional, etiqueta)
  }
  let usados = 0
  for (const provincia of provincias.resultados) {
    const partes = departamentos.resultados.filter(
      item => item.provinciaId === provincia.provinciaId,
    )
    usados += partes.length
    verificarSuma(provincia, partes, `${etiqueta}/${provincia.provinciaId}`)
    verificarArea(provincia, `${etiqueta}/${provincia.provinciaId}`)
    for (const parte of partes) verificarArea(parte, etiqueta)
  }
  if (usados !== departamentos.resultados.length) {
    throw new Error(`${etiqueta}: departments without province`)
  }
}
