import { describe, expect, it } from 'vitest'
import { extraerIol } from '@/finanzas/cuentas-remuneradas-usd/extraccion/extraerIol.js'

describe('extraerIol (Real)', () => {
  it('extrae datos correctamente de IOL', async () => {
    const resultado = await extraerIol()

    expect(resultado).toBeInstanceOf(Array)

    if (resultado.length > 0) {
      expect(resultado).toHaveLength(1)
      expect(resultado[0].entidad).toBe('IOL')
      expect(typeof resultado[0].tasa).toBe('number')
      expect(resultado[0].tasa).toBeGreaterThan(0)
      if (resultado[0].tope !== null) {
        expect(resultado[0].tope).toBeGreaterThan(0)
      }
    }
  }, 30000)
})
