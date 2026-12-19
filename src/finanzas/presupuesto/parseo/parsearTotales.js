import {
  leerFilasCsv,
  parsearFechaActualizacion,
  parsearNumero,
} from '@/finanzas/presupuesto/parseo/csv.js'

export async function parsearTotalesArchivo(rutaArchivo) {
  const porAnio = {}
  let actualizado = null

  for await (const fila of leerFilasCsv(rutaArchivo)) {
    const anio = Number.parseInt(fila.ejercicio_presupuestario, 10)
    if (!Number.isFinite(anio)) continue

    const corte = parsearFechaActualizacion(fila.ultima_actualizacion_fecha)
    if (corte && (!actualizado || corte > actualizado)) actualizado = corte

    porAnio[anio] = {
      anio,
      creditoPresupuestado: parsearNumero(fila.credito_presupuestado),
      creditoVigente: parsearNumero(fila.credito_vigente),
      creditoDevengado: parsearNumero(fila.credito_devengado),
      recursosPercibidos: parsearNumero(fila.recurso_ingresado_percibido),
      corte,
    }
  }

  const anios = Object.keys(porAnio)
    .map(anio => Number.parseInt(anio, 10))
    .sort((a, b) => a - b)

  if (!anios.length) {
    throw new Error('budget totals CSV produced no years')
  }

  return { anios, porAnio, actualizado }
}
