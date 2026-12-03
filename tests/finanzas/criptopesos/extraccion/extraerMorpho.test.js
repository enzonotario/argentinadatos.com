import { describe, expect, it } from 'vitest'
import {
  MORPHO_VAULTS,
  extraerMorpho,
  fetchMorphoVaultNetApy,
} from '@/finanzas/criptopesos/extraccion/extraerMorpho.js'

describe('extraerMorpho', () => {
  it('define los 3 vaults de Fermín (KPK ETH/Arc + ARGt Prime Arb)', () => {
    expect(MORPHO_VAULTS).toHaveLength(3)
    expect(MORPHO_VAULTS.map(v => v.entidad)).toEqual([
      'KPK_ETHEREUM',
      'KPK_ARC',
      'ARGT_PRIME',
    ])
    expect(MORPHO_VAULTS.map(v => v.token)).toEqual(['wARS', 'wARS', 'ARGt'])
    expect(MORPHO_VAULTS.map(v => v.chainId)).toEqual([1, 5042, 42161])
  })

  it(
    'lee netApy de Morpho GraphQL para el vault KPK Ethereum',
    async () => {
      const vault = MORPHO_VAULTS[0]
      const { tna, name } = await fetchMorphoVaultNetApy(
        vault.address,
        vault.chainId,
      )

      expect(name).toMatch(/wARS|KPK/i)
      expect(tna).toBeTypeOf('number')
      expect(tna).toBeGreaterThan(0)
      expect(tna).toBeLessThanOrEqual(1)
    },
    20000,
  )

  it(
    'extrae las 3 filas token/entidad/tna desde Morpho',
    async () => {
      const resultado = await extraerMorpho()

      expect(resultado.length).toBeGreaterThanOrEqual(1)

      for (const item of resultado) {
        expect(item).toMatchObject({
          token: expect.any(String),
          entidad: expect.any(String),
          tna: expect.any(Number),
        })
        expect(['wARS', 'ARGt']).toContain(item.token)
        expect(['KPK_ETHEREUM', 'KPK_ARC', 'ARGT_PRIME']).toContain(item.entidad)
        expect(item.tna).toBeGreaterThan(0)
        expect(item.tna).toBeLessThanOrEqual(1)
      }

      const entidades = new Set(resultado.map(item => item.entidad))
      expect(entidades.size).toBe(resultado.length)
    },
    30000,
  )
})
