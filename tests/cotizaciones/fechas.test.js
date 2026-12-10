import { describe, expect, it } from 'vitest'
import {
  fechaArgentinaAFecha,
  fechaComunDeCotizaciones,
  fechaDeActualizacion,
  formatearFechaArgentina,
} from '@/utils/fechas.js'
import { format, isSameDay, parse } from 'date-fns'

describe('fechas de cotizaciones', () => {
  it('formatea un instante en la zona horaria de Argentina', () => {
    // 2026-09-13T02:57:00Z = 2026-09-12 23:57 ART
    expect(formatearFechaArgentina(new Date('2026-09-13T02:57:00.000Z'))).toBe(
      '2026-09-12',
    )
  })

  it('usa la fecha de actualización de la cotización', () => {
    expect(
      fechaDeActualizacion({
        fechaActualizacion: '2026-12-04T21:00:00.000Z',
      }),
    ).toBe('2026-12-04')
  })

  it('no adelanta la fecha cuando el cron corre después de medianoche', () => {
    // Caso del issue #85: el run del 5/12 a las 03:32Z (00:32 ART) recibió
    // cotizaciones actualizadas el 4/12 a las 21:00Z (18:00 ART).
    const cotizaciones = [
      { fechaActualizacion: '2026-12-04T21:00:00.000Z' },
      { fechaActualizacion: '2026-12-04T18:00:00.000Z' },
    ]

    expect(
      fechaComunDeCotizaciones(
        cotizaciones,
        new Date('2026-12-05T03:32:00.000Z'),
      ),
    ).toBe('2026-12-04')
  })

  it('mantiene la fecha del 12/9 en el límite de septiembre', () => {
    expect(
      fechaComunDeCotizaciones(
        [{ fechaActualizacion: '2026-09-13T02:57:00.000Z' }],
        new Date('2026-09-13T03:10:00.000Z'),
      ),
    ).toBe('2026-09-12')
  })

  it('usa la fecha por defecto si no hay fecha de actualización válida', () => {
    expect(
      fechaComunDeCotizaciones(
        [{ compra: 1 }, { fechaActualizacion: 'no-es-una-fecha' }],
        new Date('2026-12-05T03:32:00.000Z'),
      ),
    ).toBe('2026-12-05')
  })

  it('elige la fecha más frecuente y, en empate, la más antigua', () => {
    const cotizaciones = [
      { fechaActualizacion: '2026-12-04T21:00:00.000Z' },
      { fechaActualizacion: '2026-12-04T18:00:00.000Z' },
      { fechaActualizacion: '2026-12-05T10:00:00.000Z' },
    ]

    expect(fechaComunDeCotizaciones(cotizaciones)).toBe('2026-12-04')
  })

  it('devuelve null para una lista vacía', () => {
    expect(fechaComunDeCotizaciones([])).toBeNull()
  })

  it.each([
    'UTC',
    'America/Argentina/Buenos_Aires',
    'America/Los_Angeles',
    'Asia/Tokyo',
  ])('conserva el día calendario de Argentina con TZ=%s', zona => {
    const zonaOriginal = process.env.TZ
    process.env.TZ = zona

    try {
      const fecha = fechaArgentinaAFecha('2026-12-05')

      expect(format(fecha, 'yyyy/MM/dd')).toBe('2026/12/05')
      expect(
        isSameDay(fecha, parse('2026-12-05', 'yyyy-MM-dd', new Date())),
      ).toBe(true)
    } finally {
      if (zonaOriginal === undefined) {
        delete process.env.TZ
      } else {
        process.env.TZ = zonaOriginal
      }
    }
  })

  it('el día civil de Argentina no cambia cerca de medianoche UTC', () => {
    // 2026-12-05T02:00Z = 2026-12-04 23:00 ART
    expect(formatearFechaArgentina(new Date('2026-12-05T02:00:00.000Z'))).toBe(
      '2026-12-04',
    )
    expect(
      format(
        fechaArgentinaAFecha(
          formatearFechaArgentina(new Date('2026-12-05T02:00:00.000Z')),
        ),
        'yyyy-MM-dd',
      ),
    ).toBe('2026-12-04')
  })
})
