import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import {
  URL_BANCO_DEL_SOL,
  enriquecerPlazoFijoConBancoDelSol,
  extraerBancoDelSolPlazoFijo,
  mapearBancoDelSolPlazoFijoUsd,
  mapearBancoDelSolUvaPrecancelable,
  parsearBancoDelSolPlazoFijoPdf,
  parsearBancoDelSolPlazoFijoTradicionalDolares,
  parsearBancoDelSolPlazoFijoTradicionalPesos,
  parsearBancoDelSolUvaPrecancelable,
} from '@/finanzas/tasas/plazo-fijo/extraccion/extraerBancoDelSol.js'

const fixturesDir = join(dirname(fileURLToPath(import.meta.url)), 'fixtures')
const textoPdf = readFileSync(
  join(fixturesDir, 'banco-del-sol-plazo-fijo.pdf.txt'),
  'utf8',
)

describe('parsearBancoDelSolPlazoFijoTradicionalPesos', () => {
  it('parsea 30/60/90 días en pesos Banca Individuos', () => {
    const tasas = parsearBancoDelSolPlazoFijoTradicionalPesos(textoPdf)

    expect(tasas.map(t => t.plazoMinDias)).toEqual([30, 60, 90])
    expect(tasas.find(t => t.plazoMinDias === 30)?.tna).toBe(0.23)
    expect(tasas.find(t => t.plazoMinDias === 60)?.tna).toBe(0.2325)
    expect(tasas.find(t => t.plazoMinDias === 90)?.tna).toBe(0.235)
  })
})

describe('parsearBancoDelSolPlazoFijoTradicionalDolares', () => {
  it('parsea tramos USD Banca Individuos (App)', () => {
    const tasas = parsearBancoDelSolPlazoFijoTradicionalDolares(textoPdf)

    expect(tasas.map(t => t.plazoMinDias)).toEqual([30, 60, 90, 180, 365])
    expect(tasas.find(t => t.plazoMinDias === 30)?.tna).toBe(0.0125)
    expect(tasas.find(t => t.plazoMinDias === 90)?.tna).toBe(0.0175)
    expect(tasas.find(t => t.plazoMinDias === 365)?.tna).toBe(0.03)
  })
})

describe('mapearBancoDelSolPlazoFijoUsd', () => {
  it('arma proveedor USD con tasas[]', () => {
    const item = mapearBancoDelSolPlazoFijoUsd(textoPdf)

    expect(item).toMatchObject({
      entidad: 'BANCO DEL SOL S.A.',
      moneda: 'USD',
      canal: 'App',
      tna: 0.0125,
    })
    expect(item.tasas).toHaveLength(5)
  })
})

describe('parsearBancoDelSolUvaPrecancelable', () => {
  it('parsea tramos UVA y tasa de precancelación', () => {
    const uva = parsearBancoDelSolUvaPrecancelable(textoPdf)

    expect(uva.tnaPrecancelacion).toBe(0.1)
    expect(uva.tramos.map(t => t.plazoMinDias)).toEqual([90, 180, 270, 365])
    expect(uva.tramos.find(t => t.plazoMinDias === 90)?.tna).toBe(0.001)
    expect(uva.tramos.find(t => t.plazoMinDias === 365)?.tna).toBe(0.0175)
  })
})

describe('parsearBancoDelSolPlazoFijoPdf', () => {
  it('arma detalle tradicional + UVA', () => {
    const detalle = parsearBancoDelSolPlazoFijoPdf(textoPdf)

    expect(detalle).not.toBeNull()
    expect(detalle.tna30).toBe(0.23)
    expect(detalle.condicionesCorto).toBe('App / otros canales')
    expect(detalle.enlace).toBe(URL_BANCO_DEL_SOL)
    expect(detalle.tasas).toHaveLength(3)
    expect(detalle.tasas.every(t => t.etiqueta === 'App')).toBe(true)
  })
})

describe('mapearBancoDelSolUvaPrecancelable', () => {
  it('emite una fila por plazo', () => {
    const filas = mapearBancoDelSolUvaPrecancelable(
      parsearBancoDelSolUvaPrecancelable(textoPdf),
    )

    expect(filas).toHaveLength(4)
    expect(filas[0]).toMatchObject({
      id: 'banco-del-sol-90',
      entidad: 'Banco del Sol',
      plazoMinDias: 90,
      tna: 0.001,
      tnaPrecancelacion: 0.1,
    })
  })
})

describe('enriquecerPlazoFijoConBancoDelSol', () => {
  it('enriquece BANCO DEL SOL S.A.', () => {
    const detalle = parsearBancoDelSolPlazoFijoPdf(textoPdf)
    const items = enriquecerPlazoFijoConBancoDelSol(
      [
        {
          entidad: 'BANCO DEL SOL S.A.',
          tnaClientes: 0.1,
          tnaNoClientes: 0.1,
        },
        { entidad: 'BANCO MACRO S.A.', tnaClientes: 0.2 },
      ],
      detalle,
    )

    expect(items[0].tasas).toHaveLength(3)
    expect(items[0].tnaClientes).toBe(0.23)
    expect(items[0].condicionesCorto).toBe('App / otros canales')
    expect(items[1].tasas).toBeUndefined()
  })
})

describe('extraerBancoDelSolPlazoFijo', () => {
  it(
    'extrae tasas vigentes desde el PDF oficial',
    async () => {
      const detalle = await extraerBancoDelSolPlazoFijo()

      expect(detalle).not.toBeNull()
      expect(detalle.tasas.length).toBeGreaterThanOrEqual(3)
      expect(detalle.tna30).toBeGreaterThan(0.05)
      expect(detalle.uvaPrecancelable.tramos.length).toBeGreaterThanOrEqual(2)
      expect(detalle.uvaPrecancelable.tnaPrecancelacion).toBeGreaterThan(0)
    },
    60000,
  )
})
