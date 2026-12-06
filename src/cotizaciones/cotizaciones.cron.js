import { fechaArgentinaAFecha } from '@/utils/fechas.js'
import { extraerCotizaciones } from '@/cotizaciones/extraccion/extraerCotizaciones.js'
import { guardarCotizaciones } from '@/cotizaciones/guardado/guardarCotizaciones.js'
import { extraerDolares } from '@/cotizaciones/extraccion/extraerDolares.js'
import { guardarDolares } from '@/cotizaciones/guardado/guardarDolares.js'

export async function cronCotizaciones() {
  const cotizaciones = await extraerCotizaciones()

  if (cotizaciones.length > 0) {
    await guardarCotizaciones(
      cotizaciones,
      fechaArgentinaAFecha(cotizaciones[0].fecha),
    )
  }

  const dolares = await extraerDolares()

  if (dolares.length > 0) {
    await guardarDolares(dolares, fechaArgentinaAFecha(dolares[0].fecha))
  }

  return true
}
