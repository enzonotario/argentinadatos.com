import { describe, expect, it, vi } from 'vitest'
import { extraerPlazoFijoUsd } from '@/finanzas/tasas/plazo-fijo-usd/extraccion/extraerPlazoFijoUsd.js'

vi.mock('@/finanzas/tasas/plazo-fijo/extraccion/extraerBancoDelSol.js', () => ({
  extraerBancoDelSolPlazoFijoUsd: vi.fn(async () => null),
}))

vi.mock(
  '@/finanzas/tasas/plazo-fijo/extraccion/extraerBancoProvincia.js',
  () => ({
    extraerBancoProvinciaPlazoFijoUsd: vi.fn(async () => null),
  }),
)

vi.mock('@/finanzas/tasas/plazo-fijo/extraccion/extraerBrubank.js', () => ({
  extraerBrubankPlazoFijoUsd: vi.fn(async () => ({
    entidad: 'BRUBANK S.A.U.',
    nombreComercial: 'Brubank',
    moneda: 'USD',
  })),
}))

vi.mock('@/finanzas/tasas/plazo-fijo/extraccion/extraerBbva.js', () => ({
  extraerBbvaPlazoFijoUsd: vi.fn(async () => ({
    entidad: 'BANCO BBVA ARGENTINA S.A.',
    nombreComercial: 'BBVA',
    logo: 'https://api.argentinadatos.com/static/logos/bbva.png',
    moneda: 'USD',
    canal: 'Canales electrónicos',
  })),
}))

describe('extraerPlazoFijoUsd', () => {
  it('incluye a BBVA junto con el resto de los proveedores', async () => {
    const items = await extraerPlazoFijoUsd()

    expect(items.map(item => item.entidad)).toEqual([
      'BRUBANK S.A.U.',
      'BANCO BBVA ARGENTINA S.A.',
    ])
    expect(items[1]).toMatchObject({
      nombreComercial: 'BBVA',
      canal: 'Canales electrónicos',
      moneda: 'USD',
    })
  })
})
