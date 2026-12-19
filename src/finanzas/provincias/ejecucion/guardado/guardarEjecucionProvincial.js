import { escribirRuta, leerRuta } from '@/utils/rutas.js'
import { PROVINCIAS } from '@/finanzas/provincias/provincias.js'
import { materializarProvincias } from '@/finanzas/provincias/ejecucion/parseo/parsearEjecucionApnf.js'
import { poblacionDeProvincia } from '@/finanzas/provincias/ejecucion/poblacion/poblacionProvincial.js'
import { promedioCerAnual } from '@/finanzas/indices/cer/extraccion/extraerIndiceCer.js'

function enriquecerProvincias(valoresPorId, anio, poblacion) {
  return materializarProvincias(valoresPorId).map(provincia => ({
    id: provincia.id,
    nombre: provincia.nombre,
    poblacion: poblacionDeProvincia(poblacion, provincia.id, anio),
    ingresosTotales: provincia.ingresosTotales,
    ingresosCorrientes: provincia.ingresosCorrientes,
    ingresosTributarios: provincia.ingresosTributarios,
    ingresosTributariosPropios: provincia.ingresosTributariosPropios,
    coparticipacion: provincia.coparticipacion,
    transferenciasCorrientes: provincia.transferenciasCorrientes,
    gastosTotales: provincia.gastosTotales,
    gastosCorrientes: provincia.gastosCorrientes,
    gastoPersonal: provincia.gastoPersonal,
    gastoCapital: provincia.gastoCapital,
    resultadoEconomico: provincia.resultadoEconomico,
    resultadoPrimario: provincia.resultadoPrimario,
    resultadoFinanciero: provincia.resultadoFinanciero,
  }))
}

export function guardarEjecucionProvincial(extraccion, cerItems = []) {
  const { fuente, actualizado, anios, porAnio, poblacion } = extraccion

  escribirRuta('/finanzas/provincias/ejecucion', {
    fuente,
    actualizado,
    anios,
    provincias: PROVINCIAS,
  })

  const series = Object.fromEntries(
    PROVINCIAS.map(provincia => [
      provincia.id,
      {
        id: provincia.id,
        nombre: provincia.nombre,
        fuente,
        unidad: 'millones de pesos',
        serie: [],
      },
    ]),
  )

  for (const anio of anios) {
    const bloque = porAnio[anio]
    const provincias = enriquecerProvincias(bloque.provincias, anio, poblacion)

    escribirRuta(`/finanzas/provincias/ejecucion/${anio}`, {
      anio,
      trimestre: bloque.trimestre,
      unidad: 'millones de pesos',
      cerPromedioAnio: promedioCerAnual(cerItems, anio),
      provincias,
    })

    for (const provincia of provincias) {
      series[provincia.id].serie.push({
        anio,
        trimestre: bloque.trimestre,
        poblacion: provincia.poblacion,
        ingresosTotales: provincia.ingresosTotales,
        ingresosCorrientes: provincia.ingresosCorrientes,
        ingresosTributarios: provincia.ingresosTributarios,
        ingresosTributariosPropios: provincia.ingresosTributariosPropios,
        coparticipacion: provincia.coparticipacion,
        transferenciasCorrientes: provincia.transferenciasCorrientes,
        gastosTotales: provincia.gastosTotales,
        gastosCorrientes: provincia.gastosCorrientes,
        gastoPersonal: provincia.gastoPersonal,
        gastoCapital: provincia.gastoCapital,
        resultadoEconomico: provincia.resultadoEconomico,
        resultadoPrimario: provincia.resultadoPrimario,
        resultadoFinanciero: provincia.resultadoFinanciero,
      })
    }
  }

  for (const provincia of PROVINCIAS) {
    escribirRuta(
      `/finanzas/provincias/ejecucion/series/${provincia.id}`,
      series[provincia.id],
    )
  }

  return {
    anios,
    provincias: PROVINCIAS.length,
  }
}

export function leerCerPublicado() {
  return leerRuta('/finanzas/indices/cer') || []
}
