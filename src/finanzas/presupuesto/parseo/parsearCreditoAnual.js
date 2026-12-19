import { PROVINCIAS } from '@/finanzas/provincias/provincias.js'
import {
  FINALIDADES,
  OTROS_UBICACION,
  esOtroUbicacion,
  esProvinciaGeoref,
  idGeorefDesdeDgsiaf,
} from '@/finanzas/presupuesto/catalogo.js'
import {
  leerFilasCsv,
  parsearFechaActualizacion,
  parsearNumeroCrudo,
  redondear,
} from '@/finanzas/presupuesto/parseo/csv.js'

function montosVacios() {
  return {
    presupuestado: 0,
    vigente: 0,
    comprometido: 0,
    devengado: 0,
    pagado: 0,
  }
}

function acumular(destino, fila) {
  destino.presupuestado += parsearNumeroCrudo(fila.credito_presupuestado) || 0
  destino.vigente += parsearNumeroCrudo(fila.credito_vigente) || 0
  destino.comprometido += parsearNumeroCrudo(fila.credito_comprometido) || 0
  destino.devengado += parsearNumeroCrudo(fila.credito_devengado) || 0
  destino.pagado += parsearNumeroCrudo(fila.credito_pagado) || 0
}

function redondearMontos(montos) {
  return {
    presupuestado: redondear(montos.presupuestado),
    vigente: redondear(montos.vigente),
    comprometido: redondear(montos.comprometido),
    devengado: redondear(montos.devengado),
    pagado: redondear(montos.pagado),
  }
}

function finalidadVacia() {
  return Object.fromEntries(
    FINALIDADES.map(finalidad => [
      finalidad.id,
      {
        ...montosVacios(),
        funciones: Object.fromEntries(
          finalidad.funciones.map(funcion => [funcion.id, montosVacios()]),
        ),
      },
    ]),
  )
}

export function materializarFinalidades(porFinalidad) {
  return FINALIDADES.map(finalidad => {
    const bloque = porFinalidad?.[finalidad.id] || {
      ...montosVacios(),
      funciones: {},
    }
    const funciones = finalidad.funciones.map(funcion => ({
      id: funcion.id,
      nombre: funcion.nombre,
      devengado: redondear(bloque.funciones?.[funcion.id]?.devengado || 0),
    }))
    return {
      id: finalidad.id,
      nombre: finalidad.nombre,
      devengado: redondear(
        funciones.reduce((acc, funcion) => acc + (funcion.devengado || 0), 0),
      ),
      funciones,
    }
  })
}

export function materializarGeografia(porGeo) {
  const provincias = PROVINCIAS.map(provincia => ({
    id: provincia.id,
    nombre: provincia.nombre,
    ...redondearMontos(porGeo?.[provincia.id] || montosVacios()),
  }))

  const otros = OTROS_UBICACION.map(item => ({
    id: item.id,
    nombre: item.nombre,
    ...redondearMontos(porGeo?.[item.id] || montosVacios()),
  }))

  return { provincias, otros }
}

export async function parsearCreditoAnualArchivo(rutaArchivo, anioEsperado) {
  const totales = montosVacios()
  const porGeo = {}
  const porFinalidad = finalidadVacia()
  let anio = anioEsperado ?? null
  let corte = null
  let filas = 0

  for await (const fila of leerFilasCsv(rutaArchivo)) {
    filas++
    const anioFila = Number.parseInt(
      fila.ejercicio_presupuestario || fila.impacto_presupuestario_anio,
      10,
    )
    if (Number.isFinite(anioFila)) anio = anioFila

    const corteFila = parsearFechaActualizacion(fila.ultima_actualizacion_fecha)
    if (corteFila) corte = corteFila

    acumular(totales, fila)

    const geoId = idGeorefDesdeDgsiaf(fila.ubicacion_geografica_id)
    if (geoId && (esProvinciaGeoref(geoId) || esOtroUbicacion(geoId))) {
      if (!porGeo[geoId]) porGeo[geoId] = montosVacios()
      acumular(porGeo[geoId], fila)
    }

    const finalidadId = Number.parseInt(fila.finalidad_id, 10)
    const funcionId = Number.parseInt(fila.funcion_id, 10)
    if (porFinalidad[finalidadId]) {
      acumular(porFinalidad[finalidadId], fila)
      if (porFinalidad[finalidadId].funciones[funcionId]) {
        acumular(porFinalidad[finalidadId].funciones[funcionId], fila)
      }
    }
  }

  if (!filas) {
    throw new Error(`annual credit CSV ${rutaArchivo} produced no rows`)
  }
  if (!Number.isFinite(anio)) {
    throw new Error(`annual credit CSV ${rutaArchivo} is missing the year`)
  }

  return {
    anio,
    corte,
    filas,
    totales: redondearMontos(totales),
    porGeo,
    geografia: materializarGeografia(porGeo),
    finalidades: materializarFinalidades(porFinalidad),
  }
}
