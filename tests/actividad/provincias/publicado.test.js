import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const rutaVab = path.resolve('datos/v1/actividad/provincias/vab/index.json')

describe('VAB provincial publicado', () => {
  it.skipIf(!fs.existsSync(rutaVab))(
    'cierra el total nacional y replica el VAB 2004 de CEPAL',
    () => {
      const filas = JSON.parse(fs.readFileSync(rutaVab, 'utf8'))
      const anios = [...new Set(filas.map(fila => fila.anio))].sort(
        (a, b) => a - b,
      )
      expect(anios[0]).toBe(2004)

      for (const anio of anios) {
        const total = filas.find(
          fila => fila.anio === anio && fila.tipo === 'total',
        )
        const suma = filas
          .filter(
            fila =>
              fila.anio === anio &&
              (fila.tipo === 'provincia' || fila.tipo === 'no-distribuido'),
          )
          .reduce((acc, fila) => acc + fila.valor, 0)
        expect(Math.abs(suma - total.valor)).toBeLessThan(0.01)
      }

      const total2004 = filas.find(
        fila => fila.anio === 2004 && fila.tipo === 'total',
      )
      expect(total2004.valor).toBeGreaterThan(412427 - 1)
      expect(total2004.valor).toBeLessThan(412427 + 1)
    },
  )
})
