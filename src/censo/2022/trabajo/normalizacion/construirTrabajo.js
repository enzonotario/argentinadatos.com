import {
  CAMPOS_ACTIVIDAD,
  CAMPOS_PREVISION,
  CAMPOS_SALUD,
  FUENTE_TRABAJO,
  METODOLOGIA_TRABAJO,
} from '@/censo/2022/trabajo/catalogo.js'
import {
  indexarDepartamentosGeo,
  resolverDepartamentoGeo,
} from '@/censo/2022/educacion/normalizacion/construirEducacion.js'

const DEPARTAMENTO_SIN_CUADRO = '94028'
const DEPARTAMENTO_OMITIDO = '94021'

function bloqueVacio(campos) {
  return Object.fromEntries(campos.map(campo => [campo, null]))
}

function copiarBloque(origen, campos) {
  if (!origen) return bloqueVacio(campos)
  const bloque = bloqueVacio(campos)
  for (const campo of campos) {
    bloque[campo] = origen[campo] ?? null
  }
  return bloque
}

function camposTrabajo(origen = {}) {
  return {
    actividad: copiarBloque(origen.actividad, CAMPOS_ACTIVIDAD),
    prevision: copiarBloque(origen.prevision, CAMPOS_PREVISION),
    salud: copiarBloque(origen.salud, CAMPOS_SALUD),
  }
}

function bloqueCompleto(bloque) {
  return Object.values(bloque).every(valor => valor != null)
}

function sumarBloque(destino, origen) {
  if (!bloqueCompleto(origen)) return destino
  for (const campo of Object.keys(destino)) {
    destino[campo] += origen[campo]
  }
  return destino
}

function bloquesIguales(a, b) {
  return Object.keys(a).every(campo => a[campo] === b[campo])
}

function verificarBloque(bloque, campos, etiqueta) {
  if (!bloqueCompleto(bloque)) return
  if (campos === CAMPOS_ACTIVIDAD) {
    if (
      bloque.ocupados + bloque.desocupados + bloque.inactivos !==
      bloque.base
    ) {
      throw new Error(`Activity counts do not match base for ${etiqueta}`)
    }
  }
  if (campos === CAMPOS_PREVISION) {
    if (bloque.perciben + bloque.noPerciben !== bloque.base) {
      throw new Error(`Pension counts do not match base for ${etiqueta}`)
    }
  }
  if (campos === CAMPOS_SALUD) {
    if (
      bloque.obraSocialPrepaga +
        bloque.programasEstatales +
        bloque.sinCobertura !==
      bloque.base
    ) {
      throw new Error(`Health counts do not match base for ${etiqueta}`)
    }
  }
}

function indexarPorId(items) {
  const mapa = new Map()
  for (const item of items) {
    if (item.id) mapa.set(item.id, item)
  }
  return mapa
}

function verificarSumas(payloadPais, payloadDepartamentos) {
  const porProvincia = new Map()

  for (const departamento of payloadDepartamentos.departamentos) {
    const provinciaId = departamento.provincia.id
    if (!porProvincia.has(provinciaId)) {
      porProvincia.set(provinciaId, camposTrabajo())
      for (const bloque of ['actividad', 'prevision', 'salud']) {
        for (const campo of Object.keys(
          porProvincia.get(provinciaId)[bloque],
        )) {
          porProvincia.get(provinciaId)[bloque][campo] = 0
        }
      }
    }
    const acumulado = porProvincia.get(provinciaId)
    sumarBloque(acumulado.actividad, departamento.actividad)
    sumarBloque(acumulado.prevision, departamento.prevision)
    sumarBloque(acumulado.salud, departamento.salud)
  }

  const paisDesdeProvincias = {
    actividad: Object.fromEntries(CAMPOS_ACTIVIDAD.map(campo => [campo, 0])),
    prevision: Object.fromEntries(CAMPOS_PREVISION.map(campo => [campo, 0])),
    salud: Object.fromEntries(CAMPOS_SALUD.map(campo => [campo, 0])),
  }

  for (const provincia of payloadPais.provincias) {
    const suma = porProvincia.get(provincia.id)
    if (!suma) {
      throw new Error(`No departments for province ${provincia.id}`)
    }
    for (const bloque of ['actividad', 'prevision', 'salud']) {
      if (!bloquesIguales(suma[bloque], provincia[bloque])) {
        throw new Error(
          `Department ${bloque} totals do not match province ${provincia.id}`,
        )
      }
      sumarBloque(paisDesdeProvincias[bloque], provincia[bloque])
    }
  }

  for (const bloque of ['actividad', 'prevision', 'salud']) {
    if (
      !bloquesIguales(paisDesdeProvincias[bloque], payloadPais.pais[bloque])
    ) {
      throw new Error(
        `Province ${bloque} totals do not match the national total`,
      )
    }
  }

  return {
    provincias: payloadPais.provincias.length,
    departamentos: payloadDepartamentos.departamentos.length,
    pais: payloadPais.pais.actividad.base,
  }
}

export function verificarConsistenciaTrabajo(
  payloadPais,
  payloadDepartamentos,
) {
  verificarBloque(payloadPais.pais.actividad, CAMPOS_ACTIVIDAD, 'país')
  verificarBloque(payloadPais.pais.prevision, CAMPOS_PREVISION, 'país')
  verificarBloque(payloadPais.pais.salud, CAMPOS_SALUD, 'país')

  for (const provincia of payloadPais.provincias) {
    verificarBloque(provincia.actividad, CAMPOS_ACTIVIDAD, provincia.id)
    verificarBloque(provincia.prevision, CAMPOS_PREVISION, provincia.id)
    verificarBloque(provincia.salud, CAMPOS_SALUD, provincia.id)
  }

  for (const departamento of payloadDepartamentos.departamentos) {
    verificarBloque(departamento.actividad, CAMPOS_ACTIVIDAD, departamento.id)
    verificarBloque(departamento.prevision, CAMPOS_PREVISION, departamento.id)
    verificarBloque(departamento.salud, CAMPOS_SALUD, departamento.id)
  }

  return verificarSumas(payloadPais, payloadDepartamentos)
}

function resolverGeo(indice, provinciaId, fila) {
  if (fila.id && indice.porId.has(fila.id)) return indice.porId.get(fila.id)
  return resolverDepartamentoGeo(indice, provinciaId, fila.nombre)
}

export function construirTrabajoPublico({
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
  const publicados = new Set()

  for (const jurisdiccion of jurisdicciones) {
    const provincia = provinciasPorId.get(jurisdiccion.id)
    if (!provincia) {
      throw new Error(`Unknown province id ${jurisdiccion.id}`)
    }

    const previsionPorId = indexarPorId(jurisdiccion.prevision.departamentos)
    const saludPorId = indexarPorId(jurisdiccion.salud.departamentos)

    if (
      jurisdiccion.actividad.departamentos.length !==
        jurisdiccion.prevision.departamentos.length ||
      jurisdiccion.actividad.departamentos.length !==
        jurisdiccion.salud.departamentos.length
    ) {
      throw new Error(
        `Work cuadros have different department counts for ${jurisdiccion.id}`,
      )
    }

    for (const fila of jurisdiccion.actividad.departamentos) {
      if (fila.id === DEPARTAMENTO_OMITIDO) continue

      const geo = resolverGeo(indice, jurisdiccion.id, fila)
      if (!geo) {
        throw new Error(
          `No geo department match for ${jurisdiccion.id} ${fila.nombre}`,
        )
      }

      const prevision =
        previsionPorId.get(fila.id) ||
        jurisdiccion.prevision.departamentos.find(
          item => item.nombre === fila.nombre,
        )
      const salud =
        saludPorId.get(fila.id) ||
        jurisdiccion.salud.departamentos.find(
          item => item.nombre === fila.nombre,
        )
      if (!prevision || !salud) {
        throw new Error(`Missing pension or health counts for ${geo.id}`)
      }

      const registro = {
        id: geo.id,
        nombre: geo.nombre,
        provincia: {
          id: provincia.id,
          nombre: provincia.nombre,
        },
        ...camposTrabajo({
          actividad: fila.actividad,
          prevision: prevision.prevision,
          salud: salud.salud,
        }),
      }

      departamentos.push(registro)
      publicados.add(geo.id)
    }

    provincias.push({
      id: provincia.id,
      nombre: provincia.nombre,
      ...camposTrabajo({
        actividad: jurisdiccion.actividad.jurisdiccion.actividad,
        prevision: jurisdiccion.prevision.jurisdiccion.prevision,
        salud: jurisdiccion.salud.jurisdiccion.salud,
      }),
    })
  }

  const geo94028 = indice.porId.get(DEPARTAMENTO_SIN_CUADRO)
  if (geo94028 && !publicados.has(DEPARTAMENTO_SIN_CUADRO)) {
    departamentos.push({
      id: geo94028.id,
      nombre: geo94028.nombre,
      provincia: {
        id: geo94028.provinciaId,
        nombre: geo94028.provinciaNombre,
      },
      ...camposTrabajo(),
    })
  }

  provincias.sort((a, b) => a.id.localeCompare(b.id))
  departamentos.sort((a, b) => a.id.localeCompare(b.id))

  const pais = {
    fuente: FUENTE_TRABAJO,
    metodologia: METODOLOGIA_TRABAJO,
    pais: camposTrabajo(nacional.pais),
    provincias,
  }

  const porDepartamento = {
    fuente: FUENTE_TRABAJO,
    metodologia: METODOLOGIA_TRABAJO,
    departamentos,
  }

  const chequeo = verificarConsistenciaTrabajo(pais, porDepartamento)

  return { pais, departamentos: porDepartamento, chequeo }
}
