import { fechaComunDeCotizaciones } from '@/utils/fechas.js'
import { logGrupo, logError } from '@/log.js'

const log = logGrupo({
  fuente: 'extraerDolares',
  tipo: 'extraccion',
})

export async function extraerDolares() {
  try {
    const respuesta = await fetch('https://dolarapi.com/v1/dolares')

    const dolares = await respuesta.json()

    if (dolares.length === 0) {
      return []
    }

    const fecha = fechaComunDeCotizaciones(dolares)

    return dolares.map(dolar => ({
      casa: dolar.casa,
      compra: dolar.compra,
      venta: dolar.venta,
      fecha,
    }))
  } catch (error) {
    logError(log, error)
    throw error
  }
}
