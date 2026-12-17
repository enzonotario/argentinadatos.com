import { describe, expect, it } from 'vitest'
import { extraerPlazoFijo } from '@/finanzas/tasas/plazo-fijo/extraccion/extraerPlazoFijo.js'

const tieneFirecrawl =
  Boolean(import.meta.env.VITE_FIRECRAWL_API_KEY) &&
  Boolean(import.meta.env.VITE_FIRECRAWL_BASE_URL)

const tieneScrapiar = Boolean(import.meta.env.VITE_SCRAPIAR_API_KEY)

describe('extraerPlazoFijo', () => {
  it(
    'extrae los plazos fijos',
    async () => {
      const items = await extraerPlazoFijo()

      expect(items).toBeInstanceOf(Array)
      expect(items.length).toBeGreaterThan(0)

      for (const item of items) {
        expect(Array.isArray(item)).toBe(false)
        expect(typeof item.entidad).toBe('string')
        expect(item.entidad.trim()).not.toBe('')
        if (item.logo !== null && item.logo !== undefined) {
          expect(typeof item.logo).toBe('string')
        }
        expect(item.entidad).not.toBe('')
        if (item.tnaClientes !== null) {
          expect(typeof item.tnaClientes).toBe('number')
        }
        if (item.tnaNoClientes !== null) {
          expect(typeof item.tnaNoClientes).toBe('number')
        }
        if (item.enlace !== null) {
          expect(typeof item.enlace).toBe('string')
        }
        if (item.tasas !== undefined && item.tasas !== null) {
          expect(Array.isArray(item.tasas)).toBe(true)
          for (const tramo of item.tasas) {
            expect(typeof tramo.tna).toBe('number')
          }
        }
        if (item.condiciones !== undefined && item.condiciones !== null) {
          expect(typeof item.condiciones).toBe('string')
        }
        if (
          item.condicionesCorto !== undefined &&
          item.condicionesCorto !== null
        ) {
          expect(typeof item.condicionesCorto).toBe('string')
        }
      }

      const voii = items.find(item =>
        item.entidad?.toUpperCase().includes('VOII'),
      )
      const uala = items.find(item => item.entidad?.toUpperCase() === 'UALA')
      const macro = items.find(item =>
        item.entidad?.toUpperCase().includes('MACRO'),
      )
      const galicia = items.find(item =>
        item.entidad?.toUpperCase().includes('GALICIA'),
      )
      const brubank = items.find(item => item.entidad === 'Brubank')
      const masventas = items.find(item =>
        item.entidad?.toUpperCase().includes('MASVENTAS'),
      )
      const bancoDelSol = items.find(item =>
        item.entidad?.toUpperCase().includes('DEL SOL'),
      )
      const bbva = items.filter(item => /BBVA/i.test(item.entidad ?? ''))

      expect(voii).toBeDefined()
      expect(uala).toBeDefined()
      expect(macro).toBeDefined()
      expect(galicia).toBeDefined()
      expect(brubank).toBeDefined()
      expect(masventas).toBeDefined()
      expect(bancoDelSol).toBeDefined()
      expect(bancoDelSol.tasas).toBeInstanceOf(Array)
      expect(
        bancoDelSol.tasas.some(
          tramo => tramo.plazoMinDias === 30 && tramo.tna === 0.23,
        ),
      ).toBe(true)
      expect(bancoDelSol.condicionesCorto).toMatch(/App/)
      expect(masventas.tasas).toBeInstanceOf(Array)
      expect(masventas.tasas.length).toBeGreaterThanOrEqual(8)
      expect(
        masventas.tasas.some(
          tramo =>
            tramo.etiqueta === 'Web' &&
            tramo.plazoMinDias === 30 &&
            tramo.tna === 0.19,
        ),
      ).toBe(true)
      expect(
        masventas.tasas.some(
          tramo =>
            tramo.etiqueta === 'Electrónico' &&
            tramo.plazoMinDias === 30 &&
            tramo.tna === 0.21,
        ),
      ).toBe(true)
      expect(masventas.tnaClientes).toBe(0.21)
      expect(masventas.tnaNoClientes).toBe(0.19)
      expect(masventas.condicionesCorto).toMatch(/Electrónico/)
      expect(masventas.enlace).toMatch(/bancomasventas\.com\.ar/)
      expect(uala.tasas).toBeInstanceOf(Array)
      expect(uala.tasas.length).toBeGreaterThanOrEqual(6)
      expect(
        uala.tasas.some(
          tramo => tramo.plazoMinDias === 30 && tramo.plazoMaxDias === 30,
        ),
      ).toBe(true)
      expect(
        uala.tasas.some(
          tramo => tramo.plazoMinDias === 365 && tramo.plazoMaxDias === 365,
        ),
      ).toBe(true)
      expect(macro.tasas).toBeInstanceOf(Array)
      expect(macro.tasas.length).toBeGreaterThanOrEqual(8)
      expect(
        macro.tasas.some(
          tramo => tramo.plazoMinDias === 30 && tramo.montoMinimo === 1,
        ),
      ).toBe(true)
      expect(macro.tasas.some(tramo => tramo.montoMaximo === null)).toBe(true)
      expect(macro.enlace).toMatch(/macro\.com\.ar/)
      expect(galicia.tasas).toBeInstanceOf(Array)
      expect(
        galicia.tasas.some(
          tramo => tramo.plazoMinDias === 60 && tramo.plazoMaxDias === 60,
        ),
      ).toBe(true)
      expect(
        galicia.tasas.some(
          tramo => tramo.plazoMinDias === 365 && tramo.plazoMaxDias === 365,
        ),
      ).toBe(true)
      expect(galicia.tasas.some(tramo => tramo.plazoMinDias === 30)).toBe(false)
      expect(brubank.tasas).toBeInstanceOf(Array)
      expect(brubank.tasas.length).toBeGreaterThanOrEqual(4)
      expect(bbva.length).toBeLessThanOrEqual(1)
      if (bbva[0]?.tasas?.some(tramo => tramo.plazoMinDias === 360)) {
        expect(bbva[0].tasas.some(tramo => tramo.plazoMinDias === 365)).toBe(
          false,
        )
        expect(bbva[0].condicionesCorto).toBe(
          'Sucursales / Canales electrónicos',
        )
      }

      if (tieneFirecrawl) {
        expect(voii.tasas).toBeInstanceOf(Array)
        expect(voii.tasas.length).toBeGreaterThanOrEqual(7)
        expect(voii.tasas.some(tramo => tramo.montoMaximo === 999999)).toBe(
          true,
        )
        expect(voii.tasas.some(tramo => tramo.montoMinimo === 1000000)).toBe(
          true,
        )
        expect(
          voii.tasas.some(
            tramo => tramo.plazoMinDias === 45 && tramo.plazoMaxDias === 59,
          ),
        ).toBe(true)
        expect(
          voii.tasas.some(
            tramo => tramo.plazoMinDias === 180 && tramo.plazoMaxDias === null,
          ),
        ).toBe(true)
      }
    },
    tieneFirecrawl || tieneScrapiar ? 180000 : 10000,
  )
})
