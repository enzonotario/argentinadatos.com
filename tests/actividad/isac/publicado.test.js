import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const rutaGeneral = path.resolve('datos/v1/actividad/isac/index.json')
const rutaInsumos = path.resolve('datos/v1/actividad/isac/insumos/index.json')
const rutaMeta = path.resolve('datos/v1/actividad/isac/meta/index.json')

function mesAnteriorAnio(fecha) {
  return `${Number(fecha.slice(0, 4)) - 1}${fecha.slice(4)}`
}

describe('ISAC publicado', () => {
  it.skipIf(
    !fs.existsSync(rutaGeneral) ||
      !fs.existsSync(rutaInsumos) ||
      !fs.existsSync(rutaMeta),
  )(
    'replica la variación interanual del último mes y cubre todos los insumos del catálogo',
    () => {
      const general = JSON.parse(fs.readFileSync(rutaGeneral, 'utf8'))
      const insumos = JSON.parse(fs.readFileSync(rutaInsumos, 'utf8'))
      const meta = JSON.parse(fs.readFileSync(rutaMeta, 'utf8'))

      expect(general[0].fecha).toBe('2012-01')
      const ultimo = general.at(-1)
      expect(ultimo.fecha).toBe(meta.ultimoMes)
      expect(Number.isFinite(ultimo.variacionInteranual)).toBe(true)
      expect(Number.isFinite(ultimo.variacionMensual)).toBe(true)

      const anterior = general.find(
        fila => fila.fecha === mesAnteriorAnio(ultimo.fecha),
      )
      const yoy = (ultimo.original / anterior.original - 1) * 100
      expect(Math.abs(yoy - ultimo.variacionInteranual)).toBeLessThan(1e-9)

      if (ultimo.fecha === '2026-10') {
        expect(ultimo.variacionInteranual).toBe(-3.1501451970526233)
      }

      const ids = meta.insumos.map(item => item.id)
      expect(ids.length).toBeGreaterThanOrEqual(12)
      const delUltimo = insumos.filter(fila => fila.fecha === ultimo.fecha)
      expect(delUltimo.map(fila => fila.insumoId).sort()).toEqual(
        [...ids].sort(),
      )
      for (const fila of delUltimo) {
        expect(Number.isFinite(fila.indice)).toBe(true)
        expect(fila.insumoId).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      }

      for (const ruta of [rutaGeneral, rutaInsumos, rutaMeta]) {
        expect(fs.statSync(ruta).size).toBeLessThan(2_000_000)
      }
    },
  )
})
