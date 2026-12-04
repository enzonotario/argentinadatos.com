import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import {
  URL_MASVENTAS_PLAZO_FIJO_WEB,
  enriquecerPlazoFijoConMasventas,
  extraerMasventasPlazoFijo,
  parsearMasventasPlazoFijoWeb,
  parsearMasventasPlazoFijoWebTasas,
  parsearMasventasUvaPrecancelable,
} from '@/finanzas/tasas/plazo-fijo/extraccion/extraerMasventas.js'

const fixturesDir = join(dirname(fileURLToPath(import.meta.url)), 'fixtures')
const html = readFileSync(
  join(fixturesDir, 'masventas-plazo-fijo-web.html'),
  'utf8',
)

describe('parsearMasventasPlazoFijoWebTasas', () => {
  it('parsea tramos tradicionales del Plazo Fijo Web (sin UVA)', () => {
    const tasas = parsearMasventasPlazoFijoWebTasas(html)

    expect(tasas).toHaveLength(7)
    expect(tasas.map(tramo => tramo.plazoMinDias)).toEqual([
      30, 45, 60, 90, 120, 180, 365,
    ])
    expect(tasas.every(tramo => tramo.tna === 0.19)).toBe(true)
    expect(tasas.every(tramo => tramo.plazoMinDias === tramo.plazoMaxDias)).toBe(
      true,
    )
  })
})

describe('parsearMasventasUvaPrecancelable', () => {
  it('parsea UVA precancelable 90 días al 1%', () => {
    expect(parsearMasventasUvaPrecancelable(html)).toEqual({
      plazoMinDias: 90,
      tna: 0.01,
      tea: 0.01,
    })
  })
})

describe('parsearMasventasPlazoFijoWeb', () => {
  it('arma detalle con tasas, tna30 y UVA', () => {
    const detalle = parsearMasventasPlazoFijoWeb(html)

    expect(detalle).not.toBeNull()
    expect(detalle.tna30).toBe(0.19)
    expect(detalle.enlace).toBe(URL_MASVENTAS_PLAZO_FIJO_WEB)
    expect(detalle.condicionesCorto).toBe('Plazo Fijo Web')
    expect(detalle.uvaPrecancelable?.plazoMinDias).toBe(90)
    expect(detalle.tasas).toHaveLength(7)
  })
})

describe('enriquecerPlazoFijoConMasventas', () => {
  it('enriquece BANCO MASVENTAS S.A. y deja el resto intacto', () => {
    const detalle = parsearMasventasPlazoFijoWeb(html)

    const items = enriquecerPlazoFijoConMasventas(
      [
        {
          entidad: 'BANCO MASVENTAS S.A.',
          tnaClientes: 0.21,
          tnaNoClientes: 0.19,
          enlace: null,
        },
        {
          entidad: 'BANCO DE GALICIA Y BUENOS AIRES S.A.',
          tnaClientes: 0.2,
        },
      ],
      detalle,
    )

    expect(items[0].tasas).toHaveLength(7)
    expect(items[0].tnaClientes).toBe(0.21)
    expect(items[0].tnaNoClientes).toBe(0.19)
    expect(items[0].enlace).toBe(URL_MASVENTAS_PLAZO_FIJO_WEB)
    expect(items[0].condicionesCorto).toBe('Plazo Fijo Web')
    expect(items[1].tasas).toBeUndefined()
  })
})

describe('extraerMasventasPlazoFijo', () => {
  it(
    'extrae tasas vigentes desde Plazo Fijo Web',
    async () => {
      const detalle = await extraerMasventasPlazoFijo()

      expect(detalle).not.toBeNull()
      expect(detalle.tasas.length).toBeGreaterThanOrEqual(4)
      expect(detalle.tna30).toBeGreaterThan(0.05)
      expect(detalle.tna30).toBeLessThan(1)
      expect(
        detalle.tasas.some(
          tramo => tramo.plazoMinDias === 30 && tramo.tna === detalle.tna30,
        ),
      ).toBe(true)
      expect(detalle.uvaPrecancelable).toMatchObject({
        plazoMinDias: expect.any(Number),
        tna: expect.any(Number),
      })
    },
    60000,
  )
})
