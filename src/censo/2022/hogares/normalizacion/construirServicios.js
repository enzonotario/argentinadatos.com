import {
  BASE_HOGARES,
  FUENTE_SERVICIOS,
  INDICADOR_IDS,
  INDICADORES,
  METODOLOGIA_SERVICIOS,
} from '@/censo/2022/hogares/catalogo.js'
import { indicadoresVacios } from '@/censo/2022/hogares/parseo/hojas.js'
import {
  indexarDepartamentosGeo,
  resolverDepartamentoGeo,
} from '@/censo/2022/educacion/normalizacion/construirEducacion.js'
import { normalizarNombre } from '@/geo/normalizacion/nombres.js'

function sumarIndicadores(destino, origen) {
  for (const id of INDICADOR_IDS) {
    destino[id] += origen[id] || 0
  }
  return destino
}

function indicadoresIguales(a, b) {
  return INDICADOR_IDS.every(id => a[id] === b[id])
}

function copiarIndicadores(origen) {
  const indicadores = indicadoresVacios()
  return sumarIndicadores(indicadores, origen)
}

export function verificarConsistenciaServicios(
  payloadPais,
  payloadDepartamentos,
) {
  const porProvincia = new Map()

  for (const departamento of payloadDepartamentos.departamentos) {
    const provinciaId = departamento.provincia.id
    if (!porProvincia.has(provinciaId)) {
      porProvincia.set(provinciaId, {
        total: 0,
        indicadores: indicadoresVacios(),
      })
    }
    const acumulado = porProvincia.get(provinciaId)
    acumulado.total += departamento.total
    sumarIndicadores(acumulado.indicadores, departamento.indicadores)
  }

  const paisDesdeProvincias = { total: 0, indicadores: indicadoresVacios() }

  for (const provincia of payloadPais.provincias) {
    const suma = porProvincia.get(provincia.id)
    if (
      !suma ||
      suma.total !== provincia.total ||
      !indicadoresIguales(suma.indicadores, provincia.indicadores)
    ) {
      throw new Error(`Department totals do not match province ${provincia.id}`)
    }
    paisDesdeProvincias.total += provincia.total
    sumarIndicadores(paisDesdeProvincias.indicadores, provincia.indicadores)
  }

  if (
    paisDesdeProvincias.total !== payloadPais.pais.total ||
    !indicadoresIguales(
      paisDesdeProvincias.indicadores,
      payloadPais.pais.indicadores,
    )
  ) {
    throw new Error('Province totals do not match the national total')
  }

  return {
    provincias: payloadPais.provincias.length,
    departamentos: payloadDepartamentos.departamentos.length,
    pais: payloadPais.pais.total,
  }
}

function indexarHojas(hojas) {
  return { hojas, usadas: new Set() }
}

function resolverHojaDepartamento(indice, nombre, total) {
  const clave = normalizarNombre(nombre)
  const porNombre = indice.hojas.filter(
    hoja =>
      !indice.usadas.has(hoja) && normalizarNombre(hoja.departamento) === clave,
  )
  if (porNombre.length === 1) {
    indice.usadas.add(porNombre[0])
    return porNombre[0]
  }

  const porTotal = indice.hojas.filter(
    hoja => !indice.usadas.has(hoja) && hoja.total === total,
  )
  if (porTotal.length === 1) {
    indice.usadas.add(porTotal[0])
    return porTotal[0]
  }

  return null
}

export function combinarJurisdiccion({ agua, cloacas, gas, internet }) {
  const aguaPorNombre = indexarHojas(agua.departamentos)
  const cloacasPorNombre = indexarHojas(cloacas.departamentos)
  const internetPorNombre = indexarHojas(internet.departamentos)

  if (
    agua.departamentos.length !== cloacas.departamentos.length ||
    agua.departamentos.length !== internet.departamentos.length ||
    agua.departamentos.length !== gas.departamentos.length
  ) {
    throw new Error('Household cuadros have different department counts')
  }

  const departamentos = gas.departamentos.map(item => {
    const aguaHoja = resolverHojaDepartamento(
      aguaPorNombre,
      item.nombre,
      item.total,
    )
    const cloacasHoja = resolverHojaDepartamento(
      cloacasPorNombre,
      item.nombre,
      item.total,
    )
    const internetHoja = resolverHojaDepartamento(
      internetPorNombre,
      item.nombre,
      item.total,
    )
    if (!aguaHoja || !cloacasHoja || !internetHoja) {
      throw new Error(`Missing household indicators for ${item.nombre}`)
    }
    if (
      aguaHoja.total !== item.total ||
      cloacasHoja.total !== item.total ||
      internetHoja.total !== item.total
    ) {
      throw new Error(`Household totals differ for ${item.nombre}`)
    }

    return {
      codigo: item.codigo,
      nombre: item.nombre,
      total: item.total,
      indicadores: {
        'agua-red': aguaHoja.indicadores['agua-red'],
        cloacas: cloacasHoja.indicadores.cloacas,
        'gas-red': item.indicadores['gas-red'],
        internet: internetHoja.indicadores.internet,
        computadora: internetHoja.indicadores.computadora,
      },
    }
  })

  if (
    agua.jurisdiccion.total !== gas.jurisdiccion.total ||
    cloacas.jurisdiccion.total !== gas.jurisdiccion.total ||
    internet.jurisdiccion.total !== gas.jurisdiccion.total
  ) {
    throw new Error('Jurisdiction household totals differ across cuadros')
  }

  return {
    jurisdiccion: {
      total: gas.jurisdiccion.total,
      indicadores: {
        'agua-red': agua.jurisdiccion.indicadores['agua-red'],
        cloacas: cloacas.jurisdiccion.indicadores.cloacas,
        'gas-red': gas.jurisdiccion.indicadores['gas-red'],
        internet: internet.jurisdiccion.indicadores.internet,
        computadora: internet.jurisdiccion.indicadores.computadora,
      },
    },
    departamentos,
  }
}

export function construirServiciosPublicos({
  nacional,
  jurisdicciones,
  departamentosGeo,
}) {
  const indice = indexarDepartamentosGeo(departamentosGeo)
  const provinciasPorId = new Map()

  for (const departamento of departamentosGeo) {
    const provinciaId = String(departamento.provinciaId).padStart(2, '0')
    if (!provinciasPorId.has(provinciaId)) {
      provinciasPorId.set(provinciaId, {
        id: provinciaId,
        nombre: departamento.provinciaNombre,
      })
    }
  }

  const departamentos = []
  const provincias = []

  for (const jurisdiccion of jurisdicciones) {
    const provincia = provinciasPorId.get(jurisdiccion.id)
    if (!provincia) {
      throw new Error(`Unknown province id ${jurisdiccion.id}`)
    }

    const indicadoresProvincia = indicadoresVacios()
    let totalProvincia = 0

    for (const hoja of jurisdiccion.departamentos) {
      const geo = hoja.codigo
        ? indice.porId.get(hoja.codigo)
        : resolverDepartamentoGeo(indice, jurisdiccion.id, hoja.nombre)
      if (!geo) {
        throw new Error(
          `No geo department match for ${jurisdiccion.id} ${hoja.nombre}`,
        )
      }

      departamentos.push({
        id: geo.id,
        nombre: geo.nombre,
        provincia: {
          id: provincia.id,
          nombre: provincia.nombre,
        },
        total: hoja.total,
        indicadores: copiarIndicadores(hoja.indicadores),
      })
      totalProvincia += hoja.total
      sumarIndicadores(indicadoresProvincia, hoja.indicadores)
    }

    provincias.push({
      id: provincia.id,
      nombre: provincia.nombre,
      total: totalProvincia,
      indicadores: indicadoresProvincia,
    })
  }

  provincias.sort((a, b) => a.id.localeCompare(b.id))
  departamentos.sort((a, b) => a.id.localeCompare(b.id))

  const pais = {
    fuente: FUENTE_SERVICIOS,
    base: BASE_HOGARES,
    metodologia: METODOLOGIA_SERVICIOS,
    indicadores: INDICADORES,
    pais: {
      total: nacional.total,
      indicadores: copiarIndicadores(nacional.indicadores),
    },
    provincias,
  }

  const porDepartamento = {
    fuente: FUENTE_SERVICIOS,
    base: BASE_HOGARES,
    metodologia: METODOLOGIA_SERVICIOS,
    indicadores: INDICADORES,
    departamentos,
  }

  const chequeo = verificarConsistenciaServicios(pais, porDepartamento)

  return { pais, departamentos: porDepartamento, chequeo }
}
