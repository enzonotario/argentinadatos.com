import {
  CATEGORIA_IDS,
  CATEGORIAS,
  FUENTE_EDUCACION,
  METODOLOGIA_EDUCACION,
  POBLACION_BASE,
} from '@/censo/2022/educacion/catalogo.js'
import { categoriasVacias } from '@/censo/2022/educacion/parseo/parsearCuadroEducacion.js'
import {
  ALIAS_DEPARTAMENTO,
  normalizarNombre,
} from '@/geo/normalizacion/nombres.js'

function sumarCategorias(destino, origen) {
  for (const id of CATEGORIA_IDS) {
    destino[id] += origen[id] || 0
  }
  return destino
}

function sumaCategorias(categorias) {
  return CATEGORIA_IDS.reduce((suma, id) => suma + (categorias[id] || 0), 0)
}

function totalesIguales(a, b) {
  if (a.total !== b.total) return false
  return CATEGORIA_IDS.every(id => a.categorias[id] === b.categorias[id])
}

function verificarSumaUnidad(unidad, etiqueta) {
  if (sumaCategorias(unidad.categorias) !== unidad.total) {
    throw new Error(`Category counts do not match total for ${etiqueta}`)
  }
}

export function indexarDepartamentosGeo(departamentos) {
  const porClave = new Map()
  const porId = new Map()

  for (const departamento of departamentos || []) {
    const id = String(departamento.id).padStart(5, '0')
    const provinciaId = String(
      departamento.provinciaId || id.slice(0, 2),
    ).padStart(2, '0')
    const registro = {
      id,
      nombre: departamento.nombre,
      provinciaId,
      provinciaNombre: departamento.provinciaNombre,
    }
    porId.set(id, registro)
    porClave.set(
      `${provinciaId}|${normalizarNombre(departamento.nombre)}`,
      registro,
    )
  }

  return { porClave, porId }
}

export function resolverDepartamentoGeo(indice, provinciaId, nombre) {
  const claveNombre = normalizarNombre(nombre)
  const alias =
    ALIAS_DEPARTAMENTO[`${provinciaId}|${claveNombre}`] || claveNombre
  const encontrado = indice.porClave.get(`${provinciaId}|${alias}`)
  if (!encontrado) {
    throw new Error(
      `No geo department match for province ${provinciaId} name ${nombre}`,
    )
  }
  return encontrado
}

export function verificarConsistenciaEducacion(
  payloadPais,
  payloadDepartamentos,
) {
  verificarSumaUnidad(payloadPais.pais, 'país')

  const porProvincia = new Map()

  for (const departamento of payloadDepartamentos.departamentos) {
    verificarSumaUnidad(departamento, `departamento ${departamento.id}`)
    const provinciaId = departamento.provincia.id
    if (!porProvincia.has(provinciaId)) {
      porProvincia.set(provinciaId, {
        total: 0,
        categorias: categoriasVacias(),
      })
    }
    const acumulado = porProvincia.get(provinciaId)
    acumulado.total += departamento.total
    sumarCategorias(acumulado.categorias, departamento.categorias)
  }

  const paisDesdeProvincias = {
    total: 0,
    categorias: categoriasVacias(),
  }

  for (const provincia of payloadPais.provincias) {
    verificarSumaUnidad(provincia, `provincia ${provincia.id}`)
    const suma = porProvincia.get(provincia.id)
    if (!suma || !totalesIguales(suma, provincia)) {
      throw new Error(`Department totals do not match province ${provincia.id}`)
    }
    paisDesdeProvincias.total += provincia.total
    sumarCategorias(paisDesdeProvincias.categorias, provincia.categorias)
  }

  if (!totalesIguales(paisDesdeProvincias, payloadPais.pais)) {
    throw new Error('Province totals do not match the national total')
  }

  return {
    provincias: payloadPais.provincias.length,
    departamentos: payloadDepartamentos.departamentos.length,
    pais: payloadPais.pais.total,
  }
}

export function construirEducacionPublica({
  nacional,
  jurisdicciones,
  departamentosGeo,
  poblacionBase = POBLACION_BASE,
  metodologia = METODOLOGIA_EDUCACION,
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

    const categoriasProvincia = categoriasVacias()
    let totalProvincia = 0

    for (const hoja of jurisdiccion.parseada.departamentos) {
      const geo = resolverDepartamentoGeo(
        indice,
        jurisdiccion.id,
        hoja.departamento,
      )
      departamentos.push({
        id: geo.id,
        nombre: geo.nombre,
        provincia: {
          id: provincia.id,
          nombre: provincia.nombre,
        },
        total: hoja.total,
        categorias: hoja.categorias,
      })
      totalProvincia += hoja.total
      sumarCategorias(categoriasProvincia, hoja.categorias)
    }

    provincias.push({
      id: provincia.id,
      nombre: provincia.nombre,
      total: totalProvincia,
      categorias: categoriasProvincia,
    })
  }

  provincias.sort((a, b) => a.id.localeCompare(b.id))
  departamentos.sort((a, b) => a.id.localeCompare(b.id))

  const pais = {
    fuente: FUENTE_EDUCACION,
    poblacionBase,
    metodologia,
    categorias: CATEGORIAS,
    pais: {
      total: nacional.jurisdiccion.total,
      categorias: nacional.jurisdiccion.categorias,
    },
    provincias,
  }

  const porDepartamento = {
    fuente: FUENTE_EDUCACION,
    poblacionBase,
    metodologia,
    categorias: CATEGORIAS,
    departamentos,
  }

  const chequeo = verificarConsistenciaEducacion(pais, porDepartamento)

  return { pais, departamentos: porDepartamento, chequeo }
}
