import { describe, expect, it } from 'vitest'
import {
  fusionarSeriePorFecha,
  rangoConsulta,
} from '@/finanzas/bcra-series/normalizacion/fusionarSerie.js'
import { SERIES, SLUGS } from '@/finanzas/bcra-series/catalogo.js'

describe('bcra-series catalogo', () => {
  it('tiene slugs únicos y entre 35 y 45 series', () => {
    expect(SERIES.length).toBeGreaterThanOrEqual(35)
    expect(SERIES.length).toBeLessThanOrEqual(45)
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

  it('incluye tasas activas diarias y mensuales', () => {
    const bySlug = Object.fromEntries(SERIES.map(s => [s.slug, s]))
    const tasas = SERIES.filter(s => s.grupo === 'tasas-activas')

    expect(tasas).toHaveLength(10)
    expect(tasas.every(s => s.unidad === '% TNA')).toBe(true)
    expect(tasas.every(s => s.moneda === 'ML')).toBe(true)

    expect(bySlug['tasa-adelantos-empresas']).toMatchObject({
      id: 145,
      periodicidad: 'D',
    })
    expect(bySlug['tasa-personales']).toMatchObject({
      id: 14,
      periodicidad: 'D',
    })
    expect(bySlug['tasa-baibar']).toMatchObject({
      id: 146,
      periodicidad: 'D',
    })
    expect(bySlug['tasa-adelantos']).toMatchObject({
      id: 1199,
      periodicidad: 'M',
    })
    expect(bySlug['tasa-documentos']).toMatchObject({
      id: 1216,
      periodicidad: 'M',
    })
    expect(bySlug['tasa-hipotecarios']).toMatchObject({
      id: 1217,
      periodicidad: 'M',
    })
    expect(bySlug['tasa-hipotecarios-uva']).toMatchObject({
      id: 1240,
      periodicidad: 'M',
    })
    expect(bySlug['tasa-prendarios']).toMatchObject({
      id: 1218,
      periodicidad: 'M',
    })
    expect(bySlug['tasa-personales-fija']).toMatchObject({
      id: 1219,
      periodicidad: 'M',
    })
    expect(bySlug['tasa-tarjetas']).toMatchObject({
      id: 1215,
      periodicidad: 'M',
    })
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
