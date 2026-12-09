import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import {
  URL_BRUBANK_TASAS_INTERES,
  mapearBrubankPlazoFijo,
  mapearBrubankPlazoFijoUsd,
  mapearBrubankUvaPrecancelable,
  parsearBrubankPlazoFijoDolares,
  parsearBrubankPlazoFijoPesosPorPlan,
  parsearBrubankUvaPrecancelable,
  parsearSeccionesTasasBrubank,
} from '@/finanzas/tasas/plazo-fijo/extraccion/extraerBrubank.js'

const fixturesDir = join(dirname(fileURLToPath(import.meta.url)), 'fixtures')
const html = readFileSync(join(fixturesDir, 'brubank-tasas-interes.html'), 'utf8')

describe('parsearSeccionesTasasBrubank', () => {
  it('encuentra secciones de planes, USD y UVA', () => {
    const secciones = parsearSeccionesTasasBrubank(html)
    expect(secciones.length).toBeGreaterThanOrEqual(5)
    expect(secciones.some(s => /PLAN ONE/i.test(s.titulo))).toBe(true)
    expect(secciones.some(s => /d[oó]lares/i.test(s.titulo))).toBe(true)
    expect(secciones.some(s => /uva/i.test(s.titulo))).toBe(true)
  })
})

describe('parsearBrubankPlazoFijoPesosPorPlan', () => {
  it('parsea One/Plus/Ultra con 30–365', () => {
    const tasas = parsearBrubankPlazoFijoPesosPorPlan(html)

    expect(
      tasas.find(t => t.etiqueta === 'Plan One' && t.plazoMinDias === 30)?.tna,
    ).toBe(0.19)
    expect(
      tasas.find(t => t.etiqueta === 'Plan Plus' && t.plazoMinDias === 30)?.tna,
    ).toBe(0.2)
    expect(
      tasas.find(t => t.etiqueta === 'Plan Ultra' && t.plazoMinDias === 30)?.tna,
    ).toBe(0.21)
    expect(
      tasas.find(t => t.etiqueta === 'Plan Ultra' && t.plazoMinDias === 365)?.tna,
    ).toBe(0.22)
  })
})

describe('parsearBrubankPlazoFijoDolares', () => {
  it('parsea 0,10% en todos los plazos', () => {
    const tasas = parsearBrubankPlazoFijoDolares(html)
    expect(tasas.map(t => t.plazoMinDias)).toEqual([30, 60, 90, 180, 365])
    expect(tasas.every(t => t.tna === 0.001)).toBe(true)
  })
})

describe('parsearBrubankUvaPrecancelable', () => {
  it('parsea 90/180 y precancelación 5%', () => {
    const uva = parsearBrubankUvaPrecancelable(html)
    expect(uva?.tramos.map(t => t.plazoMinDias)).toEqual([90, 180])
    expect(uva?.tramos[0].tna).toBe(0.01)
    expect(uva?.tnaPrecancelacion).toBe(0.05)
    expect(uva?.teaPrecancelacion).toBe(0.0509)
  })
})

describe('mapearBrubankPlazoFijo', () => {
  it('arma fila ARS con planes', () => {
    const item = mapearBrubankPlazoFijo(html)
    expect(item).toMatchObject({
      entidad: 'Brubank',
      tnaClientes: 0.21,
      tnaNoClientes: 0.19,
      enlace: URL_BRUBANK_TASAS_INTERES,
    })
    expect(item.tasas.length).toBe(15)
  })
})

describe('mapearBrubankPlazoFijoUsd', () => {
  it('arma proveedor USD', () => {
    const item = mapearBrubankPlazoFijoUsd(html)
    expect(item).toMatchObject({
      entidad: 'BRUBANK S.A.U.',
      moneda: 'USD',
      tna: 0.001,
    })
    expect(item.tasas).toHaveLength(5)
  })
})

describe('mapearBrubankUvaPrecancelable', () => {
  it('emite una fila por plazo', () => {
    const filas = mapearBrubankUvaPrecancelable(
      parsearBrubankUvaPrecancelable(html),
    )
    expect(filas).toHaveLength(2)
    expect(filas[0]).toMatchObject({
      id: 'brubank-90',
      tna: 0.01,
      tnaPrecancelacion: 0.05,
    })
  })
})
