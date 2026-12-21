import { describe, expect, it } from 'vitest'
import {
  fusionarSeriePorFecha,
  rangoConsulta,
} from '@/finanzas/bcra-series/normalizacion/fusionarSerie.js'
import { SERIES, SLUGS } from '@/finanzas/bcra-series/catalogo.js'

describe('bcra-series catalogo', () => {
  it('tiene slugs únicos y entre 25 y 35 series', () => {
    expect(SERIES.length).toBeGreaterThanOrEqual(25)
    expect(SERIES.length).toBeLessThanOrEqual(35)
    expect(new Set(SLUGS).size).toBe(SLUGS.length)
    expect(new Set(SERIES.map(s => s.id)).size).toBe(SERIES.length)
  })

  it('incluye FX, depósitos y préstamos pedidos', () => {
    const bySlug = Object.fromEntries(SERIES.map(s => [s.slug, s]))
    expect(bySlug['tipo-cambio-mayorista'].id).toBe(5)
    expect(bySlug['tipo-cambio-minorista'].id).toBe(4)
    expect(bySlug['banda-inferior'].id).toBe(1187)
    expect(bySlug['banda-superior'].id).toBe(1188)
    expect(bySlug['depositos-privados-pesos'].id).toBe(1526)
    expect(bySlug['depositos-privados-usd'].moneda).toBe('ME')
    expect(bySlug['prestamos-privados-pesos'].id).toBe(1341)
    expect(bySlug['prestamos-tarjetas-pesos'].id).toBe(1351)
  })
})

describe('fusionarSeriePorFecha', () => {
  it('ordena y pisa valores revisados', () => {
    const merged = fusionarSeriePorFecha(
      [
        { fecha: '2026-01-02', valor: 1 },
        { fecha: '2026-01-01', valor: 0 },
      ],
      [
        { fecha: '2026-01-02', valor: 1.5 },
        { fecha: '2026-01-03', valor: 2 },
      ],
    )

    expect(merged).toEqual([
      { fecha: '2026-01-01', valor: 0 },
      { fecha: '2026-01-02', valor: 1.5 },
      { fecha: '2026-01-03', valor: 2 },
    ])
  })
})

describe('rangoConsulta', () => {
  const ahora = new Date('2026-12-21T15:00:00')

  it('hace backfill completo sin historial', () => {
    const rango = rangoConsulta(
      { periodicidad: 'D', desde: '1999-12-30' },
      { tieneHistorial: false, ahora },
    )
    expect(rango).toEqual({
      desde: '1999-12-30',
      hasta: '2026-12-21',
      modo: 'full',
    })
  })

  it('usa ~45 días para series diarias incrementales', () => {
    const rango = rangoConsulta(
      { periodicidad: 'D', desde: '1999-12-30' },
      { tieneHistorial: true, ahora, diasRecientes: 45 },
    )
    expect(rango.modo).toBe('incremental')
    expect(rango.desde).toBe('2026-11-06')
    expect(rango.hasta).toBe('2026-12-21')
  })

  it('usa ~4 meses para series mensuales incrementales', () => {
    const rango = rangoConsulta(
      { periodicidad: 'M', desde: '1999-12-31' },
      { tieneHistorial: true, ahora, mesesRecientes: 4 },
    )
    expect(rango.modo).toBe('incremental')
    expect(rango.desde).toBe('2026-08-21')
    expect(rango.hasta).toBe('2026-12-21')
  })
})
