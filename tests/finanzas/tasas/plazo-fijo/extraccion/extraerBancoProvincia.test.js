import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import {
  URL_BANCO_PROVINCIA_INVERTI,
  enriquecerPlazoFijoConBancoProvincia,
  mapearProvinciaPlazoFijoUsd,
  mapearProvinciaUvaPrecancelable,
  parsearProvinciaPlazoFijoDigitalPesos,
  parsearProvinciaPlazoFijoPdf,
  parsearProvinciaPlazoFijoTradicionalDolares,
  parsearProvinciaUvaPrecancelable,
  resolverUrlPdfProvinciaPlazoFijo,
} from '@/finanzas/tasas/plazo-fijo/extraccion/extraerBancoProvincia.js'

const fixturesDir = join(dirname(fileURLToPath(import.meta.url)), 'fixtures')
const textoPdf = readFileSync(
  join(fixturesDir, 'banco-provincia-plazo-fijo.pdf.txt'),
  'utf8',
)

describe('resolverUrlPdfProvinciaPlazoFijo', () => {
  it('resuelve el CDN desde el CMS de /inverti', () => {
    expect(
      resolverUrlPdfProvinciaPlazoFijo(
        JSON.stringify({ link: '/CDN/Get/plazo_fijo_tasas_vigentes' }),
      ),
    ).toBe(
      'https://www.bancoprovincia.com.ar/CDN/Get/plazo_fijo_tasas_vigentes',
    )
  })
})

describe('parsearProvinciaPlazoFijoDigitalPesos', () => {
  it('parsea Digital BIP/TAS Persona Humana', () => {
    const tasas = parsearProvinciaPlazoFijoDigitalPesos(textoPdf)

    expect(tasas.find(t => t.plazoMinDias === 30)?.tna).toBe(0.21)
    expect(tasas.find(t => t.plazoMinDias === 60)?.tna).toBe(0.2175)
    expect(tasas.find(t => t.plazoMinDias === 90)?.tna).toBe(0.22)
    expect(tasas.find(t => t.plazoMinDias === 365)?.tna).toBe(0.2325)
  })
})

describe('parsearProvinciaPlazoFijoTradicionalDolares', () => {
  it('mapea columnas 30/60/90/180/365', () => {
    const tasas = parsearProvinciaPlazoFijoTradicionalDolares(textoPdf)

    expect(tasas.map(t => t.plazoMinDias)).toEqual([30, 60, 90, 180, 365])
    expect(tasas.find(t => t.plazoMinDias === 30)?.tna).toBe(0.0125)
    expect(tasas.find(t => t.plazoMinDias === 90)?.tna).toBe(0.02)
    expect(tasas.find(t => t.plazoMinDias === 180)?.tna).toBe(0.0325)
    expect(tasas.find(t => t.plazoMinDias === 365)?.tna).toBe(0.0425)
  })
})

describe('parsearProvinciaUvaPrecancelable', () => {
  it('parsea UVA + tasa de cancelación anticipada', () => {
    const uva = parsearProvinciaUvaPrecancelable(textoPdf)

    expect(uva).toMatchObject({
      plazoMinDias: 90,
      tna: 0.01,
      tea: 0.01,
      plazoPrecancelacionDias: 30,
      tnaPrecancelacion: 0.1,
      teaPrecancelacion: 0.1038,
    })
  })
})

describe('parsearProvinciaPlazoFijoPdf', () => {
  it('arma detalle digital + UVA', () => {
    const detalle = parsearProvinciaPlazoFijoPdf(textoPdf)

    expect(detalle).not.toBeNull()
    expect(detalle.tna30).toBe(0.21)
    expect(detalle.condicionesCorto).toBe('BIP / TAS')
    expect(detalle.enlace).toBe(URL_BANCO_PROVINCIA_INVERTI)
    expect(detalle.tasas.every(t => t.etiqueta === 'BIP / TAS')).toBe(true)
  })
})

describe('mapearProvinciaPlazoFijoUsd', () => {
  it('arma proveedor USD', () => {
    const item = mapearProvinciaPlazoFijoUsd(textoPdf)

    expect(item).toMatchObject({
      entidad: 'BANCO DE LA PROVINCIA DE BUENOS AIRES',
      moneda: 'USD',
      tna: 0.0125,
    })
    expect(item.tasas).toHaveLength(5)
  })
})

describe('mapearProvinciaUvaPrecancelable', () => {
  it('emite fila banco-provincia', () => {
    const filas = mapearProvinciaUvaPrecancelable(
      parsearProvinciaUvaPrecancelable(textoPdf),
    )

    expect(filas).toHaveLength(1)
    expect(filas[0]).toMatchObject({
      id: 'banco-provincia',
      tna: 0.01,
      tnaPrecancelacion: 0.1,
    })
  })
})

describe('enriquecerPlazoFijoConBancoProvincia', () => {
  it('reemplaza tasas de Provincia', () => {
    const detalle = parsearProvinciaPlazoFijoPdf(textoPdf)
    const items = enriquecerPlazoFijoConBancoProvincia(
      [
        {
          entidad: 'BANCO DE LA PROVINCIA DE BUENOS AIRES',
          tnaClientes: 0.1,
          tnaNoClientes: 0.1,
        },
      ],
      detalle,
    )

    expect(items[0].tnaClientes).toBe(0.21)
    expect(items[0].tasas[0].plazoMinDias).toBe(30)
  })

  it('no pisa las tasas de Banco Provincia de Tierra del Fuego', () => {
    const detalle = parsearProvinciaPlazoFijoPdf(textoPdf)
    const tierraDelFuego = {
      entidad: 'BANCO PROVINCIA DE TIERRA DEL FUEGO',
      tnaClientes: 0.19,
      tnaNoClientes: 0.15,
      enlace: 'https://www.btf.com.ar/contacto/solicitud_pf_web/',
    }

    expect(
      enriquecerPlazoFijoConBancoProvincia([tierraDelFuego], detalle),
    ).toEqual([tierraDelFuego])
  })
})
