import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateRawSync } from 'node:zlib'
import {
  parsearFechaActualizacion,
  parsearLineaCsv,
  parsearNumero,
  pesosAMillones,
} from '@/finanzas/presupuesto/parseo/csv.js'
import {
  parsearSerieFinfunTexto,
  parsearSeriePibTexto,
} from '@/finanzas/presupuesto/parseo/parsearSeries.js'
import { parsearTotalesArchivo } from '@/finanzas/presupuesto/parseo/parsearTotales.js'
import { parsearCreditoAnualArchivo } from '@/finanzas/presupuesto/parseo/parsearCreditoAnual.js'
import { extraerCsvDeZip } from '@/finanzas/compartido/extraccion/zip.js'
import { idGeorefDesdeDgsiaf } from '@/finanzas/presupuesto/catalogo.js'

const fixtures = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  'fixtures',
)

describe('csv helpers', () => {
  it('parses quoted decimal commas and converts pesos to millions', () => {
    expect(parsearLineaCsv('2025,2,"114914,626039"')).toEqual([
      '2025',
      '2',
      '114914,626039',
    ])
    expect(parsearNumero('114914,626039')).toBe(114914.626)
    expect(pesosAMillones('375234598.67')).toBe(375.2346)
    expect(
      parsearFechaActualizacion(
        'Última actualización del ejercicio 2025: 05 Julio 2026.',
      ),
    ).toBe('2026-07-05')
    expect(idGeorefDesdeDgsiaf('2')).toBe('02')
    expect(idGeorefDesdeDgsiaf('99')).toBe('99')
  })
})

describe('parsearSerieFinfunTexto', () => {
  it('builds stable finalidad and funcion ids from the annual series', () => {
    const texto = fs.readFileSync(
      path.join(fixtures, 'serie_finfun_anual.csv'),
      'utf8',
    )
    const parsed = parsearSerieFinfunTexto(texto)

    expect(parsed.anios).toEqual([2004, 2025])
    expect(parsed.porAnio[2004].finalidades[0].id).toBe(1)
    expect(parsed.porAnio[2004].finalidades[0].nombre).toBe(
      'Administración gubernamental',
    )
    expect(parsed.porAnio[2004].finalidades[0].funciones[0]).toEqual({
      id: 1,
      nombre: 'Legislativa',
      devengado: 375.2346,
    })
    expect(parsed.porAnio[2025].finalidades[2].funciones[2].nombre).toBe(
      'Seguridad social',
    )
    expect(parsed.porAnio[2025].finalidades[2].funciones[2].devengado).toBe(
      71171544.9799,
    )
  })
})

describe('parsearSeriePibTexto', () => {
  it('converts GDP and spending series from pesos to millions', () => {
    const texto = fs.readFileSync(
      path.join(fixtures, 'serie_pib_anual.csv'),
      'utf8',
    )
    const parsed = parsearSeriePibTexto(texto)

    expect(parsed.anios).toEqual([2004, 2025])
    expect(parsed.porAnio[2004].gasto).toBe(64275.3489)
    expect(parsed.porAnio[2025].pib).toBe(850239798.2249)
    expect(parsed.porAnio[2025].gasto).toBe(123533955.0137)
  })
})

describe('parsearTotalesArchivo', () => {
  it('parses published totals already expressed in millions', async () => {
    const parsed = await parsearTotalesArchivo(
      path.join(fixtures, 'totales-de-presupuesto.csv'),
    )

    expect(parsed.anios).toEqual([2007, 2025, 2026])
    expect(parsed.porAnio[2025].creditoDevengado).toBe(122877771.2288)
    expect(parsed.porAnio[2026].corte).toBe('2026-12-16')
    expect(parsed.porAnio[2007].recursosPercibidos).toBe(147464.9407)
  })
})

describe('parsearCreditoAnualArchivo', () => {
  it('aggregates decimal-comma amounts and maps geo ids 96-99', async () => {
    const parsed = await parsearCreditoAnualArchivo(
      path.join(fixtures, 'credito-anual-muestra.csv'),
      2025,
    )

    expect(parsed.anio).toBe(2025)
    expect(parsed.corte).toBe('2026-07-05')
    expect(parsed.filas).toBe(12)
    expect(parsed.geografia.provincias.find(p => p.id === '02').devengado).toBe(
      124540.5495,
    )
    expect(parsed.geografia.otros.map(item => item.id)).toEqual([
      '96',
      '97',
      '98',
      '99',
      '95',
    ])
    expect(
      parsed.geografia.otros.find(item => item.id === '99').devengado,
    ).toBe(0)
    expect(parsed.geografia.otros.find(item => item.id === '97').nombre).toBe(
      'Nacional',
    )
    expect(parsed.finalidades[0].funciones[0].devengado).toBeGreaterThan(0)
  })
})

describe('extraerCsvDeZip', () => {
  it('extracts a deflated CSV from a ZIP archive', async () => {
    const csv = 'a,b\n1,2\n'
    const comprimido = deflateRawSync(Buffer.from(csv))
    const nombre = Buffer.from('muestra.csv')
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(8, 8)
    local.writeUInt32LE(comprimido.length, 18)
    local.writeUInt32LE(csv.length, 22)
    local.writeUInt16LE(nombre.length, 26)

    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(8, 10)
    central.writeUInt32LE(comprimido.length, 20)
    central.writeUInt32LE(csv.length, 24)
    central.writeUInt16LE(nombre.length, 28)

    const eocd = Buffer.alloc(22)
    eocd.writeUInt32LE(0x06054b50, 0)
    eocd.writeUInt16LE(1, 8)
    eocd.writeUInt16LE(1, 10)
    eocd.writeUInt32LE(central.length + nombre.length, 12)
    eocd.writeUInt32LE(local.length + nombre.length + comprimido.length, 16)

    const zip = Buffer.concat([
      local,
      nombre,
      comprimido,
      central,
      nombre,
      eocd,
    ])

    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ad-zip-'))
    const zipPath = path.join(dir, 'muestra.zip')
    const csvPath = path.join(dir, 'muestra.csv')
    fs.writeFileSync(zipPath, zip)

    await extraerCsvDeZip(zipPath, csvPath)
    expect(fs.readFileSync(csvPath, 'utf8')).toBe(csv)
  })
})
