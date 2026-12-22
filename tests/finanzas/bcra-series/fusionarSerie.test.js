import { describe, expect, it } from 'vitest'
import {
  fusionarSeriePorFecha,
  rangoConsulta,
} from '@/finanzas/bcra-series/normalizacion/fusionarSerie.js'
import { SERIES, SLUGS } from '@/finanzas/bcra-series/catalogo.js'

describe('bcra-series catalogo', () => {
  it('tiene slugs únicos y entre 65 y 75 series', () => {
    expect(SERIES.length).toBeGreaterThanOrEqual(65)
    expect(SERIES.length).toBeLessThanOrEqual(75)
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

  it('incluye agregados monetarios, balance BCRA y factores de la base', () => {
    const bySlug = Object.fromEntries(SERIES.map(s => [s.slug, s]))
    const agregados = SERIES.filter(s => s.grupo === 'agregados-monetarios')
    const balance = SERIES.filter(s => s.grupo === 'balance-bcra')
    const factores = SERIES.filter(s => s.grupo === 'factores-base-monetaria')

    expect(agregados).toHaveLength(9)
    expect(agregados.every(s => s.periodicidad === 'D')).toBe(true)
    expect(bySlug['base-monetaria']).toMatchObject({
      id: 15,
      unidad: 'En millones de ARS',
    })
    expect(bySlug['circulacion-monetaria'].id).toBe(16)
    expect(bySlug['billetes-monedas-publico'].id).toBe(17)
    expect(bySlug['m1'].id).toBe(1232)
    expect(bySlug['m2'].id).toBe(1233)
    expect(bySlug['m3'].id).toBe(1234)
    expect(bySlug['m2-privado'].id).toBe(1239)
    expect(bySlug['m2-transaccional-privado'].id).toBe(197)
    expect(bySlug['m2-privado-variacion-interanual']).toMatchObject({
      id: 25,
      unidad: 'En porcentaje',
    })

    expect(balance).toHaveLength(13)
    expect(balance.every(s => s.periodicidad === 'D')).toBe(true)
    expect(bySlug['reservas-internacionales']).toMatchObject({
      id: 1,
      unidad: 'En millones de USD',
      moneda: 'ME',
    })
    expect(bySlug['reservas-internacionales-pesos'].id).toBe(1226)
    expect(bySlug['pasivos-monetarios']).toMatchObject({
      id: 1247,
      unidad: 'En millones de ARS',
    })
    expect(bySlug['letras-bcra-pesos'].id).toBe(1258)
    expect(bySlug['letras-bcra-usd']).toMatchObject({
      id: 1259,
      unidad: 'En millones de ARS',
      moneda: 'ME',
    })
    expect(bySlug['leliq'].id).toBe(1260)
    expect(bySlug['pases-pasivos'].id).toBe(1262)
    expect(bySlug['pases-activos'].id).toBe(1263)
    expect(bySlug['pases-posicion-neta'].id).toBe(1261)
    expect(bySlug['adelantos-transitorios'].id).toBe(1225)
    expect(bySlug['creditos-sistema-financiero'].id).toBe(1224)
    expect(bySlug['legar-lemin'].id).toBe(1223)
    expect(bySlug['depositos-tesoro-bcra'].id).toBe(1264)

    expect(factores).toHaveLength(13)
    expect(factores.every(s => s.slug.startsWith('factor-'))).toBe(true)
    expect(factores.every(s => s.unidad === 'En millones de ARS')).toBe(true)
    expect(factores.every(s => s.periodicidad === 'D')).toBe(true)
    expect(bySlug['factor-total'].id).toBe(46)
    expect(bySlug['factor-compras-divisas-privado'].id).toBe(47)
    expect(bySlug['factor-compras-divisas-tesoro'].id).toBe(48)
    expect(bySlug['factor-adelantos-transitorios'].id).toBe(49)
    expect(bySlug['factor-utilidades'].id).toBe(50)
    expect(bySlug['factor-resto-tesoro'].id).toBe(51)
    expect(bySlug['factor-pases'].id).toBe(52)
    expect(bySlug['factor-leliq'].id).toBe(53)
    expect(bySlug['factor-redescuentos'].id).toBe(54)
    expect(bySlug['factor-intereses'].id).toBe(55)
    expect(bySlug['factor-lebac'].id).toBe(56)
    expect(bySlug['factor-letras-fiscales-liquidez'].id).toBe(58)
    expect(bySlug['factor-otros'].id).toBe(59)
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
