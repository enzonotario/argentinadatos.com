import { escribirRuta } from '@/utils/rutas.js'
import { PROVINCIAS } from '@/finanzas/provincias/provincias.js'
import { poblacionDeProvincia } from '@/finanzas/provincias/ejecucion/poblacion/poblacionProvincial.js'
import { promedioCerAnual } from '@/finanzas/indices/cer/extraccion/extraerIndiceCer.js'
import {
  FUENTE_DGSIAF,
  NOTA_CABA,
  OTROS_UBICACION,
  UNIDAD_MILLONES,
} from '@/finanzas/presupuesto/catalogo.js'
import { redondear } from '@/finanzas/presupuesto/parseo/csv.js'
import { gastoDevengadoFinfun } from '@/finanzas/presupuesto/parseo/parsearSeries.js'

function pctPib(devengado, pib) {
  if (!devengado || !pib) return null
  return redondear((devengado / pib) * 100)
}

function aniosUnicos(...listas) {
  return [...new Set(listas.flat().filter(Number.isFinite))].sort(
    (a, b) => a - b,
  )
}

function itemEjecucion(anio, extraccion, cerItems) {
  const credito = extraccion.creditoPorAnio[anio]
  const totales = extraccion.totales.porAnio[anio]
  const pib = extraccion.pib.porAnio[anio]
  const finfun = extraccion.finfun.porAnio[anio]
  const parcial = anio === extraccion.anioActual
  const corte = credito?.corte || totales?.corte || null

  let creditoPresupuestado = null
  let creditoVigente = null
  let creditoDevengado = null
  let creditoPagado = null
  let fuenteDevengado = null

  if (credito) {
    creditoPresupuestado = credito.totales.presupuestado
    creditoVigente = credito.totales.vigente
    creditoDevengado = credito.totales.devengado
    creditoPagado = credito.totales.pagado
    fuenteDevengado = 'credito-anual'
  } else if (totales) {
    creditoPresupuestado = totales.creditoPresupuestado
    creditoVigente = totales.creditoVigente
    creditoDevengado = totales.creditoDevengado
    fuenteDevengado = 'totales'
  } else if (pib) {
    creditoDevengado = pib.gasto
    fuenteDevengado = 'serie-pib'
  } else if (finfun) {
    creditoDevengado = gastoDevengadoFinfun(finfun)
    fuenteDevengado = 'serie-finfun'
  }

  const recursosPercibidos = totales?.recursosPercibidos ?? pib?.ingreso ?? null
  const pibValor = pib?.pib ?? finfun?.pib ?? null

  const item = {
    anio,
    creditoPresupuestado,
    creditoVigente,
    creditoDevengado,
    creditoPagado,
    recursosPercibidos,
    pib: pibValor,
    devengadoPctPib: pctPib(creditoDevengado, pibValor),
    cerPromedioAnio: promedioCerAnual(cerItems, anio),
    parcial,
    fuenteDevengado,
  }

  if (parcial && corte) item.corte = corte

  return item
}

function enriquecerGeo(items, anio, poblacion, incluirPoblacion) {
  return items.map(item => {
    const base = {
      id: item.id,
      nombre: item.nombre,
      presupuestado: item.presupuestado,
      vigente: item.vigente,
      devengado: item.devengado,
      pagado: item.pagado,
    }
    if (incluirPoblacion) {
      base.poblacion = poblacionDeProvincia(poblacion, item.id, anio)
    }
    return base
  })
}

export function guardarPresupuestoNacional(extraccion, cerItems = []) {
  const aniosEjecucion = aniosUnicos(
    extraccion.finfun.anios,
    extraccion.pib.anios,
    extraccion.totales.anios,
    extraccion.aniosCredito,
  )
  const aniosFinalidad = aniosUnicos(
    extraccion.finfun.anios,
    extraccion.aniosCredito,
  )
  const aniosProvincias = [...extraccion.aniosCredito].sort((a, b) => a - b)

  const serieEjecucion = aniosEjecucion.map(anio =>
    itemEjecucion(anio, extraccion, cerItems),
  )

  escribirRuta('/finanzas/presupuesto/ejecucion', {
    fuente: FUENTE_DGSIAF,
    actualizado: extraccion.actualizado,
    unidad: UNIDAD_MILLONES,
    nota: 'El crédito devengado de cada año sale de la suma del dataset credito-anual cuando ese archivo existe. Los totales de totales-de-presupuesto y, en 2024, la serie finalidad/función y el PIB pueden diferir. El año en curso es parcial.',
    serie: serieEjecucion,
  })

  const serieFinalidad = aniosFinalidad.map(anio => {
    const credito = extraccion.creditoPorAnio[anio]
    const finfun = extraccion.finfun.porAnio[anio]
    const parcial = anio === extraccion.anioActual
    const finalidades = credito?.finalidades || finfun?.finalidades || []
    const item = {
      anio,
      parcial,
      finalidades,
    }
    if (parcial && credito?.corte) item.corte = credito.corte
    return item
  })

  escribirRuta('/finanzas/presupuesto/finalidad', {
    fuente: FUENTE_DGSIAF,
    actualizado: extraccion.actualizado,
    unidad: UNIDAD_MILLONES,
    serie: serieFinalidad,
  })

  escribirRuta('/finanzas/presupuesto/provincias', {
    fuente: FUENTE_DGSIAF,
    actualizado: extraccion.actualizado,
    unidad: UNIDAD_MILLONES,
    anios: aniosProvincias,
    provincias: PROVINCIAS,
    otros: OTROS_UBICACION,
    nota: NOTA_CABA,
  })

  const series = Object.fromEntries(
    PROVINCIAS.map(provincia => [
      provincia.id,
      {
        id: provincia.id,
        nombre: provincia.nombre,
        fuente: FUENTE_DGSIAF,
        unidad: UNIDAD_MILLONES,
        nota: NOTA_CABA,
        serie: [],
      },
    ]),
  )

  for (const anio of aniosProvincias) {
    const credito = extraccion.creditoPorAnio[anio]
    const parcial = anio === extraccion.anioActual
    const provincias = enriquecerGeo(
      credito.geografia.provincias,
      anio,
      extraccion.poblacion,
      true,
    )
    const otros = enriquecerGeo(
      credito.geografia.otros,
      anio,
      extraccion.poblacion,
      false,
    )

    const payload = {
      anio,
      parcial,
      unidad: UNIDAD_MILLONES,
      cerPromedioAnio: promedioCerAnual(cerItems, anio),
      nota: NOTA_CABA,
      provincias,
      otros,
      totales: credito.totales,
    }
    if (parcial && credito.corte) payload.corte = credito.corte

    escribirRuta(`/finanzas/presupuesto/provincias/${anio}`, payload)

    for (const provincia of provincias) {
      series[provincia.id].serie.push({
        anio,
        parcial,
        poblacion: provincia.poblacion,
        presupuestado: provincia.presupuestado,
        vigente: provincia.vigente,
        devengado: provincia.devengado,
        pagado: provincia.pagado,
        cerPromedioAnio: payload.cerPromedioAnio,
      })
    }
  }

  for (const provincia of PROVINCIAS) {
    escribirRuta(
      `/finanzas/presupuesto/provincias/series/${provincia.id}`,
      series[provincia.id],
    )
  }

  return {
    aniosEjecucion,
    aniosFinalidad,
    aniosProvincias,
  }
}
