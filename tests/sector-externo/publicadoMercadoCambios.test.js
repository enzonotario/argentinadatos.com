import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const rutaSerie = path.resolve(
  'datos/v1/sector-externo/mercado-cambios/index.json',
)
const rutaConceptos = path.resolve(
  'datos/v1/sector-externo/mercado-cambios/conceptos/index.json',
)
const rutaMeta = path.resolve(
  'datos/v1/sector-externo/mercado-cambios/meta/index.json',
)
const rutaSectores = path.resolve(
  'datos/v1/sector-externo/mercado-cambios/sectores/index.json',
)
const rutaBalance = path.resolve(
  'datos/v1/sector-externo/balance-cambiario/index.json',
)

describe('mercado de cambios publicado', () => {
  it.skipIf(
    !fs.existsSync(rutaSerie) ||
      !fs.existsSync(rutaConceptos) ||
      !fs.existsSync(rutaMeta) ||
      !fs.existsSync(rutaSectores),
  )('cubre 2026-09, deriva ingresos/egresos y conserva el balance', () => {
    const serie = JSON.parse(fs.readFileSync(rutaSerie, 'utf8'))
    const conceptos = JSON.parse(fs.readFileSync(rutaConceptos, 'utf8'))
    const meta = JSON.parse(fs.readFileSync(rutaMeta, 'utf8'))
    const sectores = JSON.parse(fs.readFileSync(rutaSectores, 'utf8'))

    expect(serie[0].fecha).toBe('2003-01-01')
    expect(meta.unidad).toContain('millones')
    expect(meta.conceptos.length).toBeGreaterThan(90)

    const mes = serie.find(fila => fila.fecha === '2026-09-01')
    expect(mes).toBeTruthy()
    expect(Math.round(mes.ingresos)).toBe(16186)
    expect(Math.round(mes.egresos)).toBe(15968)
    expect(mes.neto).toBeCloseTo(218.35, 2)
    expect(mes.resultado).toBeCloseTo(218.3467, 4)

    const conceptosMes = conceptos.filter(fila => fila.fecha === '2026-09-01')
    expect(
      conceptosMes.some(
        fila => fila.codigo === 1002 && fila.codigoPadre === 1001,
      ),
    ).toBe(true)

    const total = sectores.find(
      fila => fila.fecha === '2026-09-01' && fila.sector === 0,
    )
    const oleaginosas = sectores.find(
      fila => fila.fecha === '2026-09-01' && fila.sector === 20,
    )
    expect(total.neto).toBeCloseTo(218.3467, 3)
    expect(oleaginosas.sectorNombre).toBe('Oleaginosos y Cerealeros')
    expect(oleaginosas.neto).toBeCloseTo(3312.016, 3)

    for (const ruta of [rutaSerie, rutaConceptos, rutaSectores]) {
      expect(fs.statSync(ruta).size).toBeLessThan(5 * 1024 * 1024)
    }

    if (fs.existsSync(rutaBalance)) {
      const balance = JSON.parse(fs.readFileSync(rutaBalance, 'utf8'))
      const fila = balance.find(item => item.fecha === '2026-09-01')
      expect(fila.variacionReservas).toBe(-1641.5617)
      expect(fila.fmi).toBe(-794.2)
      expect(fila.cobrosExportacionesBienes).toBe(9534.169)
      expect(fila.pagosImportacionesBienes).toBe(6216.8062)
    }
  })
})
