import { escribirRuta, existeRuta, leerRuta } from '@/utils/rutas.js'
import { promedioCerAnual } from '@/finanzas/indices/cer/extraccion/extraerIndiceCer.js'
import { UNIDAD_MILLONES } from '@/finanzas/presupuesto/catalogo.js'
import { redondear } from '@/finanzas/presupuesto/parseo/csv.js'
import {
  FUENTE_PROYECTO,
  NOTA_LEY,
  NOTA_NINEZ,
  NOTA_PROYECTO,
  NOTA_RECURSOS,
  TIPO_PROYECTO,
  leyAprobada,
  tramite,
} from '@/finanzas/presupuesto/proyecto/catalogo.js'

function ejecucionPorAnio() {
  if (!existeRuta('/finanzas/presupuesto/ejecucion')) return {}
  const publicado = leerRuta('/finanzas/presupuesto/ejecucion')
  return Object.fromEntries(
    (publicado?.serie || []).map(item => [item.anio, item]),
  )
}

function itemTotal(anio, bloque, cerItems, ejecucion) {
  const gastoTotal = bloque.finalidad.gastoTotal
  const recursosTotal = bloque.recursos.recursosTotal
  const item = {
    anio,
    tipo: TIPO_PROYECTO,
    gastoTotal,
    recursosTotal,
    resultado: redondear((recursosTotal || 0) - (gastoTotal || 0)),
    cerPromedioAnio: promedioCerAnual(cerItems, anio),
    leyAprobada: leyAprobada(anio),
    tramite: tramite(anio),
  }

  const ejecutado = ejecucion[anio]
  if (ejecutado) {
    item.creditoInicialEjecucion = ejecutado.creditoPresupuestado ?? null
    item.devengado = ejecutado.creditoDevengado ?? null
  }

  return item
}

export function guardarProyectoPresupuesto(extraccion, cerItems = []) {
  const ejecucion = ejecucionPorAnio()
  const totales = extraccion.anios.map(anio =>
    itemTotal(anio, extraccion.porAnio[anio], cerItems, ejecucion),
  )

  escribirRuta('/finanzas/presupuesto/proyecto', {
    fuente: FUENTE_PROYECTO,
    actualizado: extraccion.actualizado,
    unidad: UNIDAD_MILLONES,
    tipo: TIPO_PROYECTO,
    nota: `${NOTA_PROYECTO} ${NOTA_LEY}`,
    anios: extraccion.anios,
    totales,
  })

  escribirRuta('/finanzas/presupuesto/proyecto/finalidad', {
    fuente: FUENTE_PROYECTO,
    actualizado: extraccion.actualizado,
    unidad: UNIDAD_MILLONES,
    tipo: TIPO_PROYECTO,
    serie: extraccion.anios.map(anio => ({
      anio,
      cerPromedioAnio: promedioCerAnual(cerItems, anio),
      finalidades: extraccion.porAnio[anio].finalidad.finalidades,
    })),
  })

  escribirRuta('/finanzas/presupuesto/proyecto/jurisdicciones', {
    fuente: FUENTE_PROYECTO,
    actualizado: extraccion.actualizado,
    unidad: UNIDAD_MILLONES,
    tipo: TIPO_PROYECTO,
    serie: extraccion.anios.map(anio => ({
      anio,
      cerPromedioAnio: promedioCerAnual(cerItems, anio),
      jurisdicciones: extraccion.porAnio[anio].finalidad.jurisdicciones,
    })),
  })

  escribirRuta('/finanzas/presupuesto/proyecto/incisos', {
    fuente: FUENTE_PROYECTO,
    actualizado: extraccion.actualizado,
    unidad: UNIDAD_MILLONES,
    tipo: TIPO_PROYECTO,
    serie: extraccion.anios.map(anio => ({
      anio,
      cerPromedioAnio: promedioCerAnual(cerItems, anio),
      incisos: extraccion.porAnio[anio].partida.incisos,
    })),
  })

  escribirRuta('/finanzas/presupuesto/proyecto/recursos', {
    fuente: FUENTE_PROYECTO,
    actualizado: extraccion.actualizado,
    unidad: UNIDAD_MILLONES,
    tipo: TIPO_PROYECTO,
    nota: NOTA_RECURSOS,
    serie: extraccion.anios.map(anio => {
      const recursos = extraccion.porAnio[anio].recursos
      const item = {
        anio,
        cerPromedioAnio: promedioCerAnual(cerItems, anio),
        tipos: recursos.tipos,
      }
      if (recursos.figurativas !== undefined) {
        item.figurativas = recursos.figurativas
      }
      return item
    }),
  })

  escribirRuta('/finanzas/presupuesto/proyecto/ninez', {
    fuente: FUENTE_PROYECTO,
    actualizado: extraccion.actualizado,
    unidad: UNIDAD_MILLONES,
    tipo: TIPO_PROYECTO,
    nota: NOTA_NINEZ,
    cerPromedioAnio: promedioCerAnual(cerItems, 2027),
    ...extraccion.ninez,
  })

  return {
    anios: extraccion.anios,
    totales,
  }
}
