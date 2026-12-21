import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const rutaSeries = path.resolve('datos/v1/finanzas/indices/icc/index.json')
const rutaMeta = path.resolve('datos/v1/finanzas/indices/icc/meta/index.json')

describe('ICC publicado', () => {
  it.skipIf(!fs.existsSync(rutaSeries) || !fs.existsSync(rutaMeta))(
    'replica la variación mensual del ICC y cubre el catálogo en el último mes',
    () => {
      const series = JSON.parse(fs.readFileSync(rutaSeries, 'utf8'))
      const meta = JSON.parse(fs.readFileSync(rutaMeta, 'utf8'))

      expect(series[0].fecha).toBe('2015-11')
      const ultimoMes = meta.ultimoMes
      const general = series.find(
        fila => fila.fecha === ultimoMes && fila.aperturaId === 'nivel-general',
      )
      expect(general).toBeTruthy()
      expect(Number.isFinite(general.variacionMensual)).toBe(true)
      expect(Number.isFinite(general.variacionInteranual)).toBe(true)

      if (ultimoMes === '2026-11') {
        expect(general.variacionMensual).toBe(2.1)
        expect(general.variacionInteranual).toBe(30.9)
        const materiales = series.find(
          fila => fila.fecha === ultimoMes && fila.aperturaId === '01',
        )
        const mano = series.find(
          fila => fila.fecha === ultimoMes && fila.aperturaId === '02',
        )
        const gastos = series.find(
          fila => fila.fecha === ultimoMes && fila.aperturaId === '03',
        )
        expect(materiales.variacionMensual).toBe(2.2)
        expect(mano.variacionMensual).toBe(1.8)
        expect(gastos.variacionMensual).toBe(3.3)
      }

      const idsCatalogo = meta.catalogo.map(item => item.id)
      expect(idsCatalogo.length).toBeGreaterThanOrEqual(17)
      const delUltimoMes = series.filter(fila => fila.fecha === ultimoMes)
      expect(delUltimoMes.map(fila => fila.aperturaId).sort()).toEqual(
        [...idsCatalogo].sort(),
      )
    },
  )
})
