import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { inconsistenciasCgi } from '@/actividad/generacion-ingreso/normalizacion/construirCgi.js'

const base = path.resolve('datos/v1/actividad/generacion-ingreso')
const ruta = id => path.join(base, id, 'index.json')
const leer = id => JSON.parse(fs.readFileSync(ruta(id), 'utf8'))

describe.skipIf(!fs.existsSync(ruta('')))(
  'published income generation data',
  () => {
    it('matches the expected 2026-T2 totals', () => {
      const total = filas =>
        filas.find(f => f.periodo === '2026-T2' && f.sectorId === 'total')
      const puestos = leer('puestos')
      expect(puestos[0].periodo).toBe('2016-T1')
      const t2 = total(puestos)
      expect(t2.puestos).toBeCloseTo(22565.8, 2)
      expect(t2.asalariadosRegistrados).toBeCloseTo(10879.69, 2)
      expect(t2.asalariadosNoRegistrados).toBeCloseTo(5600.69, 2)
      expect(t2.noAsalariados).toBeCloseTo(6085.42, 2)
      expect(
        total(leer('ingresos')).participacion.remuneracionAsalariados,
      ).toBeCloseTo(42.94, 2)
    })

    it('has components that add up to their totals', () => {
      expect(
        inconsistenciasCgi({
          puestos: leer('puestos'),
          ingresos: leer('ingresos'),
        }),
      ).toEqual([])
    })
  },
)
