import { describe, expect, it } from 'vitest'
import { extraerDolares } from '@/cotizaciones/extraccion/extraerDolares.js'
import { guardarDolares } from '@/cotizaciones/guardado/guardarDolares.js'
import { fechaArgentinaAFecha } from '@/utils/fechas.js'
import { leerRuta } from '@/utils/rutas.js'

describe('guardarDolares', () => {
  it('guarda dolares en la fecha de actualización de las cotizaciones', async () => {
    const dolares = await extraerDolares()

    expect(dolares.length).toBeGreaterThan(0)

    const fecha = dolares[0].fecha
    const rutaFecha = fecha.replaceAll('-', '/')

    await guardarDolares(dolares, fechaArgentinaAFecha(fecha))

    const guardado = await leerRuta(`/cotizaciones/dolares/${rutaFecha}`)

    expect(guardado).toEqual(dolares)

    dolares.map(async dolar => {
      expect(
        await leerRuta(`/cotizaciones/dolares/${dolar.casa}/${rutaFecha}`),
      ).toEqual(dolar)
    })
  })
})
