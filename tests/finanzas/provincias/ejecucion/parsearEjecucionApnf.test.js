import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  parsearLibroSerieAnualApnf,
  parsearLibroTrimestralApnf,
  parsearNumero,
} from '@/finanzas/provincias/ejecucion/parseo/parsearEjecucionApnf.js'
import {
  descubrirPublicacionesApnf,
  elegirPublicacionesParaEjecucion,
} from '@/finanzas/provincias/ejecucion/extraccion/descubrirPublicacionesApnf.js'
import { promedioCerAnual } from '@/finanzas/indices/cer/extraccion/extraerIndiceCer.js'
import {
  agregarPoblacionDepartamental,
  combinarPoblacionProvincial,
  parsearPoblacionCsvDepartamental,
  parsearPoblacionProvincialXls,
} from '@/finanzas/provincias/ejecucion/poblacion/poblacionProvincial.js'

const fixtures = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  'fixtures',
)

describe('parsearNumero', () => {
  it('parses published numeric cells and empty values', () => {
    expect(parsearNumero(12.34567)).toBe(12.3457)
    expect(parsearNumero('1.234,5')).toBe(1234.5)
    expect(parsearNumero('')).toBeNull()
    expect(parsearNumero(null)).toBeNull()
  })
})

describe('parsearLibroTrimestralApnf', () => {
  it('extracts province totals and keeps missing jurisdictions as null', () => {
    const buffer = fs.readFileSync(
      path.join(fixtures, 'apnf-trimestral-2025-iv.xlsx'),
    )
    const parsed = parsearLibroTrimestralApnf(buffer)

    expect(parsed.anio).toBe(2025)
    expect(parsed.trimestre).toBe(4)
    expect(parsed.provincias['02'].ingresosCorrientes).toBe(1000)
    expect(parsed.provincias['06'].resultadoFinanciero).toBe(-50)
    expect(parsed.provincias['06'].coparticipacion).toBe(300)
    expect(parsed.provincias['06'].gastoPersonal).toBe(400)
    expect(parsed.provincias['42'].ingresosTotales).toBeNull()
    expect(parsed.provincias['42'].resultadoFinanciero).toBeNull()
    expect(parsed.provincias['94'].gastosTotales).toBe(950 + 23 * 10)
  })
})

describe('parsearLibroSerieAnualApnf', () => {
  it('builds yearly province values and treats a zeroed year as missing', () => {
    const buffer = fs.readFileSync(path.join(fixtures, 'apnf-serie-anual.xlsx'))
    const parsed = parsearLibroSerieAnualApnf(buffer)

    expect(parsed.anios).toEqual([2024, 2025])
    expect(parsed.porAnio[2024].trimestre).toBe(4)
    expect(parsed.porAnio[2025].provincias['02'].ingresosTotales).toBe(112)
    expect(parsed.porAnio[2025].provincias['06'].resultadoFinanciero).toBe(-35)
    expect(parsed.porAnio[2024].provincias['42'].ingresosTotales).toBe(51)
    expect(parsed.porAnio[2025].provincias['42'].ingresosTotales).toBeNull()
    expect(parsed.porAnio[2025].provincias['10'].ingresosTotales).toBeNull()
  })
})

describe('descubrirPublicacionesApnf', () => {
  it('finds the annual series and the latest quarter of the current year', () => {
    const html = fs.readFileSync(
      path.join(fixtures, 'ejecuciones.html'),
      'utf8',
    )
    const descubiertas = descubrirPublicacionesApnf(html)
    const elegidas = elegirPublicacionesParaEjecucion(descubiertas)

    expect(descubiertas.serieAnual.url).toContain('serie_aif-apnf-2025.xlsx')
    expect(descubiertas.trimestrales).toHaveLength(3)
    expect(elegidas.trimestrales).toEqual([
      {
        anio: 2026,
        trimestre: 2,
        url: 'https://www.argentina.gob.ar/sites/default/files/ejecuciones_presupuestarias_apnf_2026_-_trim_ii_0.xls',
      },
    ])
  })
})

describe('poblacionProvincial', () => {
  it('aggregates departmental census rows and prefers 2022+ CSV totals', async () => {
    const csv = await parsearPoblacionCsvDepartamental(
      path.join(fixtures, 'poblacion-deptos.csv'),
    )
    expect(csv.get('02|2022')).toBe(210)
    expect(csv.get('06|2022')).toBe(105)

    const xls = parsearPoblacionProvincialXls(
      fs.readFileSync(path.join(fixtures, 'poblacion-provincias.xlsx')),
    )
    expect(xls.get('02|2010')).toBe(3000)
    expect(xls.get('06|2010')).toBe(15000)

    const combinada = combinarPoblacionProvincial({
      csv2022: csv,
      provincias2010: xls,
    })
    expect(combinada.get('02|2010')).toBe(3000)
    expect(combinada.get('02|2022')).toBe(210)

    const geo = agregarPoblacionDepartamental([
      { id: '02007', anio: 2025, poblacion: 10 },
      { id: '02014', anio: 2025, poblacion: 15 },
    ])
    expect(geo.get('02|2025')).toBe(25)
  })
})

describe('promedioCerAnual', () => {
  it('averages daily CER values for the requested year', () => {
    const promedio = promedioCerAnual(
      [
        { fecha: '2024-12-31', valor: 1 },
        { fecha: '2025-01-01', valor: 10 },
        { fecha: '2025-01-02', valor: 20 },
        { fecha: '2026-01-01', valor: 30 },
      ],
      2025,
    )

    expect(promedio).toBe(15)
  })
})
