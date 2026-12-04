import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import {
  URL_MASVENTAS_PLAZO_FIJO_WEB,
  enriquecerPlazoFijoConMasventas,
  extraerMasventasPlazoFijo,
  fusionarMasventasUvaPrecancelable,
  parsearMasventasPlazoFijoElectronicoTasas,
  parsearMasventasPlazoFijoWeb,
  parsearMasventasPlazoFijoWebTasas,
  parsearMasventasUvaCondiciones,
  parsearMasventasUvaPrecancelable,
} from '@/finanzas/tasas/plazo-fijo/extraccion/extraerMasventas.js'

const fixturesDir = join(dirname(fileURLToPath(import.meta.url)), 'fixtures')
const htmlWeb = readFileSync(
  join(fixturesDir, 'masventas-plazo-fijo-web.html'),
  'utf8',
)
const htmlElectronico = readFileSync(
  join(fixturesDir, 'masventas-plazo-fijo-electronico.html'),
  'utf8',
)
const htmlUva = readFileSync(
  join(fixturesDir, 'masventas-plazo-fijo-uva.html'),
  'utf8',
)

describe('parsearMasventasPlazoFijoWebTasas', () => {
  it('parsea tramos Web con etiqueta (sin UVA)', () => {
    const tasas = parsearMasventasPlazoFijoWebTasas(htmlWeb)

    expect(tasas).toHaveLength(7)
    expect(tasas.map(tramo => tramo.plazoMinDias)).toEqual([
      30, 45, 60, 90, 120, 180, 365,
    ])
    expect(tasas.every(tramo => tramo.tna === 0.19)).toBe(true)
    expect(tasas.every(tramo => tramo.etiqueta === 'Web')).toBe(true)
  })
})

describe('parsearMasventasPlazoFijoElectronicoTasas', () => {
  it('parsea tramos Electrónico hasta $10M y omite precancelable tradicional', () => {
    const tasas = parsearMasventasPlazoFijoElectronicoTasas(htmlElectronico)

    expect(tasas).toHaveLength(7)
    expect(tasas.map(tramo => tramo.plazoMinDias)).toEqual([
      30, 45, 60, 90, 120, 180, 365,
    ])
    expect(tasas.every(tramo => tramo.tna === 0.21)).toBe(true)
    expect(tasas.every(tramo => tramo.etiqueta === 'Electrónico')).toBe(true)
    expect(tasas.every(tramo => tramo.montoMaximo === 10_000_000)).toBe(true)
  })
})

describe('parsearMasventasUvaPrecancelable', () => {
  it('parsea UVA precancelable de la tabla Web', () => {
    expect(parsearMasventasUvaPrecancelable(htmlWeb)).toEqual({
      plazoMinDias: 90,
      tna: 0.01,
      tea: 0.01,
    })
  })
})

describe('parsearMasventasUvaCondiciones', () => {
  it('lee plazo, precancelación y montos de la página UVA', () => {
    expect(parsearMasventasUvaCondiciones(htmlUva)).toMatchObject({
      plazoMinDias: 180,
      plazoPrecancelacionDias: 30,
      avisoPrecancelacionDias: 5,
      montoMinimo: 1000,
      montoMaximo: 5_000_000,
      tna: 0.01,
    })
  })
})

describe('fusionarMasventasUvaPrecancelable', () => {
  it('prioriza plazo/condiciones de la página UVA sobre la fila Web', () => {
    expect(
      fusionarMasventasUvaPrecancelable(
        parsearMasventasUvaPrecancelable(htmlWeb),
        parsearMasventasUvaCondiciones(htmlUva),
      ),
    ).toEqual({
      plazoMinDias: 180,
      plazoMaxDias: 180,
      plazoPrecancelacionDias: 30,
      avisoPrecancelacionDias: 5,
      montoMinimo: 1000,
      montoMaximo: 5_000_000,
      tna: 0.01,
      tea: 0.01,
    })
  })
})

describe('parsearMasventasPlazoFijoWeb', () => {
  it('combina Web + Electrónico con etiquetas', () => {
    const detalle = parsearMasventasPlazoFijoWeb(htmlWeb, htmlElectronico)

    expect(detalle).not.toBeNull()
    expect(detalle.tnaWeb30).toBe(0.19)
    expect(detalle.tnaElectronico30).toBe(0.21)
    expect(detalle.enlace).toBe(URL_MASVENTAS_PLAZO_FIJO_WEB)
    expect(detalle.condicionesCorto).toBe('Web / Electrónico')
    expect(detalle.tasas).toHaveLength(14)
    expect(
      detalle.tasas.filter(tramo => tramo.etiqueta === 'Electrónico'),
    ).toHaveLength(7)
    expect(detalle.tasas.filter(tramo => tramo.etiqueta === 'Web')).toHaveLength(
      7,
    )
  })
})

describe('enriquecerPlazoFijoConMasventas', () => {
  it('enriquece BANCO MASVENTAS S.A. con ambos canales', () => {
    const detalle = parsearMasventasPlazoFijoWeb(htmlWeb, htmlElectronico)

    const items = enriquecerPlazoFijoConMasventas(
      [
        {
          entidad: 'BANCO MASVENTAS S.A.',
          tnaClientes: 0.1,
          tnaNoClientes: 0,
          enlace: null,
        },
        {
          entidad: 'BANCO DE GALICIA Y BUENOS AIRES S.A.',
          tnaClientes: 0.2,
        },
      ],
      detalle,
    )

    expect(items[0].tasas).toHaveLength(14)
    expect(items[0].tnaClientes).toBe(0.21)
    expect(items[0].tnaNoClientes).toBe(0.19)
    expect(items[0].enlace).toBe(URL_MASVENTAS_PLAZO_FIJO_WEB)
    expect(items[0].condicionesCorto).toBe('Web / Electrónico')
    expect(items[1].tasas).toBeUndefined()
  })
})

describe('extraerMasventasPlazoFijo', () => {
  it(
    'extrae tasas vigentes Web + Electrónico',
    async () => {
      const detalle = await extraerMasventasPlazoFijo()

      expect(detalle).not.toBeNull()
      expect(detalle.tasas.length).toBeGreaterThanOrEqual(8)
      expect(detalle.tnaWeb30).toBeGreaterThan(0.05)
      expect(detalle.tnaElectronico30).toBeGreaterThan(detalle.tnaWeb30)
      expect(
        detalle.tasas.some(
          tramo =>
            tramo.etiqueta === 'Electrónico' && tramo.plazoMinDias === 30,
        ),
      ).toBe(true)
      expect(
        detalle.tasas.some(
          tramo => tramo.etiqueta === 'Web' && tramo.plazoMinDias === 30,
        ),
      ).toBe(true)
    },
    60000,
  )
})
