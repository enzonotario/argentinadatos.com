import { describe, expect, it } from 'vitest'
import { extraerPlazoFijoPrecancelable } from '@/finanzas/tasas/plazo-fijo-precancelable/extraccion/extraerPlazoFijoPrecancelable.js'

describe('extraerPlazoFijoPrecancelable', () => {
  it('extrae proveedores con condiciones de plazo fijo precancelable', async () => {
    const proveedores = await extraerPlazoFijoPrecancelable()

    expect(proveedores).toBeInstanceOf(Array)
    expect(proveedores.length).toBeGreaterThan(0)

    // BBVA suele devolver 403; se valida solo si aparece.
    for (const id of ['bna', 'banco-provincia', 'bbva']) {
      const proveedor = proveedores.find(p => p.id === id)
      if (id === 'bbva' && !proveedor) continue

      expect(proveedor).toBeDefined()
      expect(proveedor).toMatchObject({
        id,
        entidad: expect.any(String),
        logo: expect.any(String),
        enlace: expect.any(String),
        moneda: 'ARS',
        plazoMinDias: expect.any(Number),
        plazoPrecancelacionDias: expect.any(Number),
      })
      expect(proveedor.entidad).not.toBe('')
      expect(proveedor.plazoMinDias).toBeGreaterThan(0)
      expect(proveedor.plazoPrecancelacionDias).toBeGreaterThan(0)
      expect(proveedor.plazoPrecancelacionDias).toBeLessThanOrEqual(
        proveedor.plazoMinDias,
      )

      for (const campo of [
        'plazoMaxDias',
        'avisoPrecancelacionDias',
        'montoMinimo',
        'montoMaximo',
        'tna',
        'tea',
        'tnaPrecancelacion',
        'teaPrecancelacion',
      ]) {
        if (proveedor[campo] !== null) {
          expect(typeof proveedor[campo]).toBe('number')
        }
      }
    }

    const masventas = proveedores.find(p => p.id === 'banco-masventas')
    expect(masventas).toBeDefined()
    expect(masventas).toMatchObject({
      id: 'banco-masventas',
      entidad: 'Banco Masventas',
      moneda: 'ARS',
      plazoMinDias: 180,
      plazoMaxDias: 180,
      plazoPrecancelacionDias: 30,
      avisoPrecancelacionDias: 5,
      montoMinimo: 1000,
      montoMaximo: 5_000_000,
      tna: 0.01,
      tea: 0.01,
    })
    expect(masventas.enlace).toMatch(/bancomasventas\.com\.ar/)
    expect(masventas.plazoPrecancelacionDias).toBeLessThanOrEqual(
      masventas.plazoMinDias,
    )

    const sol = proveedores.filter(p => p.entidad === 'Banco del Sol')
    expect(sol.length).toBeGreaterThanOrEqual(2)
    expect(sol.every(p => p.tnaPrecancelacion === 0.1)).toBe(true)
    expect(sol.some(p => p.plazoMinDias === 90 && p.tna === 0.001)).toBe(true)
  }, 60000)
})
