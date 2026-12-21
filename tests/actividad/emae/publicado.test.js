import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const rutaGeneral = path.resolve('datos/v1/actividad/emae/index.json')
const rutaSectores = path.resolve('datos/v1/actividad/emae/sectores/index.json')
const rutaMeta = path.resolve('datos/v1/actividad/emae/meta/index.json')

function redondearDecima(valor) {
  return Math.round(valor * 10) / 10
}

describe('EMAE publicado', () => {
  it.skipIf(
    !fs.existsSync(rutaGeneral) ||
      !fs.existsSync(rutaSectores) ||
      !fs.existsSync(rutaMeta),
  )(
    'replica la variación interanual del informe INDEC y cubre todos los sectores del último mes',
    () => {
      const general = JSON.parse(fs.readFileSync(rutaGeneral, 'utf8'))
      const sectores = JSON.parse(fs.readFileSync(rutaSectores, 'utf8'))
      const meta = JSON.parse(fs.readFileSync(rutaMeta, 'utf8'))

      expect(general[0].fecha).toBe('2004-01')
      const ultimo = general.at(-1)
      expect(ultimo.fecha).toBe(meta.ultimoMes)
      expect(Number.isFinite(ultimo.variacionInteranual)).toBe(true)
      expect(Number.isFinite(ultimo.variacionMensual)).toBe(true)

      const mismoMesAnterior = general.find(
        fila =>
          fila.fecha ===
          `${Number(ultimo.fecha.slice(0, 4)) - 1}${ultimo.fecha.slice(4)}`,
      )
      const yoyCalculada =
        (ultimo.original / mismoMesAnterior.original - 1) * 100
      expect(Math.abs(yoyCalculada - ultimo.variacionInteranual)).toBeLessThan(
        1e-9,
      )

      if (ultimo.fecha === '2026-09') {
        expect(redondearDecima(ultimo.variacionInteranual)).toBe(-1.2)
        expect(redondearDecima(ultimo.variacionMensual)).toBe(1.1)
      }

      if (ultimo.fecha === '2026-10') {
        expect(ultimo.original).toBeCloseTo(150.0175, 3)
        expect(ultimo.desestacionalizada).toBeCloseTo(152.1512, 3)
        expect(redondearDecima(ultimo.variacionInteranual)).toBe(-1.8)
        const septiembre = general.find(fila => fila.fecha === '2026-09')
        expect(septiembre.variacionInteranual).toBeCloseTo(-1.1, 1)
        expect(ultimo.variacionMensual).toBeCloseTo(
          (ultimo.desestacionalizada / septiembre.desestacionalizada - 1) * 100,
          10,
        )
      }

      const idsCatalogo = meta.sectores.map(item => item.id)
      expect(idsCatalogo.length).toBeGreaterThanOrEqual(15)
      const delUltimoMes = sectores.filter(fila => fila.fecha === ultimo.fecha)
      expect(delUltimoMes.map(fila => fila.sectorId).sort()).toEqual(
        [...idsCatalogo].sort(),
      )
      for (const fila of delUltimoMes) {
        expect(Number.isFinite(fila.indice)).toBe(true)
        expect(Number.isFinite(fila.variacionInteranual)).toBe(true)
        expect(fila).not.toHaveProperty('incidencia')
      }
    },
  )
})
