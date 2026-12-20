import {
  CAMPOS_SUMA,
  FUENTE_POBLACION,
  METODOLOGIA_POBLACION,
  POBLACION_2010_NO_COMPARABLE,
} from '@/censo/2022/poblacion/catalogo.js'
import {
  indexarDepartamentosGeo,
  resolverDepartamentoGeo,
} from '@/censo/2022/educacion/normalizacion/construirEducacion.js'
import {
  ALIAS_DEPARTAMENTO,
  normalizarNombre,
} from '@/geo/normalizacion/nombres.js'

const ALIAS_EXTRA = {
  '94|antartida argentina e islas del atlantico sur': 'antartida argentina',
}

function camposVacios() {
  return {
    poblacion: null,
    poblacion2010: null,
    varones: null,
    mujeres: null,
    poblacion0a14: null,
    poblacion15a64: null,
    poblacion65ymas: null,
    superficieKm2: null,
    densidad: null,
    viviendas: null,
  }
}

function copiarCampos(origen) {
  const campos = camposVacios()
  for (const clave of Object.keys(campos)) {
    campos[clave] = origen[clave] ?? null
  }
  return campos
}

function resolverGeo(indice, provinciaId, { id, nombre }) {
  if (id && indice.porId.has(id)) return indice.porId.get(id)
  if (!nombre) return null

  const claveNombre = normalizarNombre(nombre)
  const alias =
    ALIAS_EXTRA[`${provinciaId}|${claveNombre}`] ||
    ALIAS_DEPARTAMENTO[`${provinciaId}|${claveNombre}`] ||
    claveNombre
  return (
    indice.porClave.get(`${provinciaId}|${alias}`) ||
    resolverDepartamentoGeo(indice, provinciaId, nombre)
  )
}

function indexarPorId(items) {
  const mapa = new Map()
  for (const item of items) {
    if (item.id) mapa.set(item.id, item)
  }
  return mapa
}

function indexarHojasPorNombre(hojas) {
  return { hojas, usadas: new Set() }
}

function resolverHoja(indice, nombre, total) {
  const clave = normalizarNombre(nombre)
  const porNombre = indice.hojas.filter(
    hoja =>
      !indice.usadas.has(hoja) && normalizarNombre(hoja.departamento) === clave,
  )
  if (porNombre.length === 1) {
    indice.usadas.add(porNombre[0])
    return porNombre[0]
  }

  const alias =
    ALIAS_EXTRA[`94|${clave}`] || ALIAS_DEPARTAMENTO[`94|${clave}`] || null
  if (alias) {
    const porAlias = indice.hojas.filter(
      hoja =>
        !indice.usadas.has(hoja) &&
        normalizarNombre(hoja.departamento) === alias,
    )
    if (porAlias.length === 1) {
      indice.usadas.add(porAlias[0])
      return porAlias[0]
    }
  }

  const porTotal = indice.hojas.filter(
    hoja => !indice.usadas.has(hoja) && hoja.poblacion === total,
  )
  if (porTotal.length === 1) {
    indice.usadas.add(porTotal[0])
    return porTotal[0]
  }

  const porTotalEdad = indice.hojas.filter(
    hoja => !indice.usadas.has(hoja) && hoja.total === total,
  )
  if (porTotalEdad.length === 1) {
    indice.usadas.add(porTotalEdad[0])
    return porTotalEdad[0]
  }

  return null
}

function poblacion2010Comparable(id, valor) {
  if (POBLACION_2010_NO_COMPARABLE[id]) return null
  return valor
}

export function verificarConsistenciaPoblacion(
  payloadPais,
  payloadDepartamentos,
) {
  const porProvincia = new Map()

  for (const departamento of payloadDepartamentos.departamentos) {
    const provinciaId = departamento.provincia.id
    if (!porProvincia.has(provinciaId)) {
      porProvincia.set(
        provinciaId,
        Object.fromEntries(CAMPOS_SUMA.map(campo => [campo, 0])),
      )
    }
    const acumulado = porProvincia.get(provinciaId)
    for (const campo of CAMPOS_SUMA) {
      if (departamento[campo] == null) {
        throw new Error(
          `Department ${departamento.id} is missing ${campo} for the sum check`,
        )
      }
      acumulado[campo] += departamento[campo]
    }
  }

  const paisDesdeProvincias = Object.fromEntries(
    CAMPOS_SUMA.map(campo => [campo, 0]),
  )

  for (const provincia of payloadPais.provincias) {
    const suma = porProvincia.get(provincia.id)
    if (!suma) {
      throw new Error(`No departments for province ${provincia.id}`)
    }
    for (const campo of CAMPOS_SUMA) {
      if (suma[campo] !== provincia[campo]) {
        throw new Error(
          `Department ${campo} totals do not match province ${provincia.id}`,
        )
      }
      paisDesdeProvincias[campo] += provincia[campo]
    }
  }

  for (const campo of CAMPOS_SUMA) {
    if (paisDesdeProvincias[campo] !== payloadPais.pais[campo]) {
      throw new Error(
        `Province ${campo} totals do not match the national total`,
      )
    }
  }

  return {
    provincias: payloadPais.provincias.length,
    departamentos: payloadDepartamentos.departamentos.length,
    pais: payloadPais.pais.poblacion,
  }
}

export function construirPoblacionPublica({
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

    const densidadPorId = indexarPorId(jurisdiccion.densidad.departamentos)
    const viviendasPorId = indexarPorId(jurisdiccion.viviendas.departamentos)
    const sexoPorNombre = indexarHojasPorNombre(jurisdiccion.sexo.departamentos)
    const edadPorNombre = indexarHojasPorNombre(jurisdiccion.edad.departamentos)

    const acumulado = Object.fromEntries(CAMPOS_SUMA.map(campo => [campo, 0]))

    for (const fila of jurisdiccion.poblacion.departamentos) {
      if (fila.id === '94021' || fila.poblacion == null) continue

      const geo = resolverGeo(indice, jurisdiccion.id, fila)
      if (!geo) {
        throw new Error(
          `No geo department match for ${jurisdiccion.id} ${fila.nombre}`,
        )
      }

      const densidad = densidadPorId.get(geo.id) || densidadPorId.get(fila.id)
      const viviendas =
        viviendasPorId.get(geo.id) || viviendasPorId.get(fila.id)
      const sexo = resolverHoja(sexoPorNombre, fila.nombre, fila.poblacion)
      const edad = resolverHoja(edadPorNombre, fila.nombre, fila.poblacion)
      if (!densidad || !viviendas || !sexo || !edad) {
        throw new Error(
          `Missing demographic fields for ${geo.id} ${fila.nombre}`,
        )
      }
      if (sexo.poblacion !== fila.poblacion) {
        throw new Error(`Sex total does not match population for ${geo.id}`)
      }

      const registro = {
        id: geo.id,
        nombre: geo.nombre,
        provincia: {
          id: provincia.id,
          nombre: provincia.nombre,
        },
        ...copiarCampos({
          poblacion: fila.poblacion,
          poblacion2010: poblacion2010Comparable(geo.id, fila.poblacion2010),
          varones: sexo.varones,
          mujeres: sexo.mujeres,
          poblacion0a14: edad.poblacion0a14,
          poblacion15a64: edad.poblacion15a64,
          poblacion65ymas: edad.poblacion65ymas,
          superficieKm2: densidad.superficieKm2,
          densidad: densidad.densidad,
          viviendas: viviendas.viviendas,
        }),
      }

      if (
        registro.varones != null &&
        registro.mujeres != null &&
        registro.varones + registro.mujeres !== registro.poblacion
      ) {
        throw new Error(`Sex counts do not match population for ${geo.id}`)
      }

      departamentos.push(registro)
      for (const campo of CAMPOS_SUMA) {
        acumulado[campo] += registro[campo]
      }
    }

    if (acumulado.poblacion !== jurisdiccion.poblacion.jurisdiccion.poblacion) {
      throw new Error(
        `Department population does not match province ${jurisdiccion.id}`,
      )
    }

    provincias.push({
      id: provincia.id,
      nombre: provincia.nombre,
      ...copiarCampos({
        poblacion: jurisdiccion.poblacion.jurisdiccion.poblacion,
        poblacion2010: jurisdiccion.poblacion.jurisdiccion.poblacion2010,
        varones: jurisdiccion.sexo.jurisdiccion.varones,
        mujeres: jurisdiccion.sexo.jurisdiccion.mujeres,
        poblacion0a14: jurisdiccion.edad.jurisdiccion.poblacion0a14,
        poblacion15a64: jurisdiccion.edad.jurisdiccion.poblacion15a64,
        poblacion65ymas: jurisdiccion.edad.jurisdiccion.poblacion65ymas,
        superficieKm2: jurisdiccion.densidad.jurisdiccion.superficieKm2,
        densidad: jurisdiccion.densidad.jurisdiccion.densidad,
        viviendas: jurisdiccion.viviendas.jurisdiccion.viviendas,
      }),
    })
  }

  provincias.sort((a, b) => a.id.localeCompare(b.id))
  departamentos.sort((a, b) => a.id.localeCompare(b.id))

  const pais = {
    fuente: FUENTE_POBLACION,
    metodologia: METODOLOGIA_POBLACION,
    pais: copiarCampos({
      poblacion: nacional.poblacion.jurisdiccion.poblacion,
      poblacion2010: nacional.poblacion.jurisdiccion.poblacion2010,
      varones: nacional.sexo.jurisdiccion.varones,
      mujeres: nacional.sexo.jurisdiccion.mujeres,
      poblacion0a14: nacional.edad.jurisdiccion.poblacion0a14,
      poblacion15a64: nacional.edad.jurisdiccion.poblacion15a64,
      poblacion65ymas: nacional.edad.jurisdiccion.poblacion65ymas,
      superficieKm2: nacional.densidad.jurisdiccion.superficieKm2,
      densidad: nacional.densidad.jurisdiccion.densidad,
      viviendas: nacional.viviendas.jurisdiccion.viviendas,
    }),
    provincias,
  }

  const porDepartamento = {
    fuente: FUENTE_POBLACION,
    metodologia: METODOLOGIA_POBLACION,
    departamentos,
  }

  const chequeo = verificarConsistenciaPoblacion(pais, porDepartamento)

  return { pais, departamentos: porDepartamento, chequeo }
}
