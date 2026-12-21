import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const rutaBp = path.resolve('datos/v1/sector-externo/balanza-pagos/index.json')
const rutaServicios = path.resolve(
  'datos/v1/sector-externo/balanza-pagos/servicios/index.json',
)
const rutaDeuda = path.resolve(
  'datos/v1/sector-externo/deuda-externa/index.json',
)
const rutaPii = path.resolve(
  'datos/v1/sector-externo/posicion-inversion/index.json',
)
const rutaMeta = path.resolve('datos/v1/sector-externo/meta/index.json')

describe('sector externo publicado', () => {
  it.skipIf(
    !fs.existsSync(rutaBp) ||
      !fs.existsSync(rutaDeuda) ||
      !fs.existsSync(rutaMeta),
  )(
    'cubre el último trimestre, cierra sectores de deuda y deja JSON livianos',
    () => {
      const bp = JSON.parse(fs.readFileSync(rutaBp, 'utf8'))
      const deuda = JSON.parse(fs.readFileSync(rutaDeuda, 'utf8'))
      const meta = JSON.parse(fs.readFileSync(rutaMeta, 'utf8'))
      const servicios = fs.existsSync(rutaServicios)
        ? JSON.parse(fs.readFileSync(rutaServicios, 'utf8'))
        : []
      const pii = fs.existsSync(rutaPii)
        ? JSON.parse(fs.readFileSync(rutaPii, 'utf8'))
        : []

      expect(bp[0].fecha).toBe(meta.cobertura.balanzaPagos.desde)
      expect(bp.at(-1).fecha).toBe(meta.ultimoTrimestre.balanzaPagos)
      expect(bp.at(-1).fecha).toMatch(/^\d{4}-Q[1-4]$/)
      expect(meta.unidad).toContain('millones')

      const ultimo = meta.ultimoTrimestre.deudaExterna
      const delUltimo = deuda.filter(fila => fila.fecha === ultimo)
      const total = delUltimo.find(fila => fila.sectorId === 'total')
      const sectores = delUltimo.filter(fila => fila.sectorId !== 'total')
      expect(sectores.map(fila => fila.sectorId).sort()).toEqual(
        [
          'banco-central',
          'gobierno-general',
          'inversion-directa',
          'otros-sectores',
          'sociedades-depositos',
        ].sort(),
      )
      const suma = sectores.reduce((acc, fila) => acc + (fila.monto || 0), 0)
      expect(Math.abs(total.monto - suma)).toBeLessThan(0.05)

      if (bp.at(-1).fecha === '2026-Q2') {
        expect(Math.round(bp.at(-1).cuentaCorriente)).toBe(2214)
        expect(Math.round(bp.at(-1).bienes)).toBe(9293)
        expect(Math.round(bp.at(-1).servicios)).toBe(-2102)
        expect(Math.round(total.monto)).toBe(327855)
      }

      if (pii.length) {
        const ultimoPii = pii.at(-1)
        expect(
          Math.abs(ultimoPii.activos - ultimoPii.pasivos - ultimoPii.neta),
        ).toBeLessThan(0.05)
        if (ultimoPii.fecha === '2026-Q2') {
          expect(Math.round(ultimoPii.neta)).toBe(33860)
        }
      }

      if (servicios.length) {
        expect(
          servicios.some(
            fila =>
              fila.fecha === meta.ultimoTrimestre.servicios &&
              fila.servicioId === 'total',
          ),
        ).toBe(true)
      }

      const bytes = [rutaBp, rutaDeuda, rutaMeta, rutaServicios, rutaPii]
        .filter(ruta => fs.existsSync(ruta))
        .map(ruta => fs.statSync(ruta).size)
      for (const size of bytes) {
        expect(size).toBeLessThan(2_000_000)
      }
    },
  )
})
