import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const rutaManufacturero = path.resolve(
  'datos/v1/actividad/ipi/manufacturero/index.json',
)
const rutaDivisiones = path.resolve(
  'datos/v1/actividad/ipi/manufacturero/divisiones/index.json',
)
const rutaMinero = path.resolve('datos/v1/actividad/ipi/minero/index.json')
const rutaDesglose = path.resolve(
  'datos/v1/actividad/ipi/minero/desglose/index.json',
)
const rutaMeta = path.resolve('datos/v1/actividad/ipi/meta/index.json')

function mesAnteriorAnio(fecha) {
  return `${Number(fecha.slice(0, 4)) - 1}${fecha.slice(4)}`
}

describe('IPI publicado', () => {
  it.skipIf(
    !fs.existsSync(rutaManufacturero) ||
      !fs.existsSync(rutaDivisiones) ||
      !fs.existsSync(rutaMinero) ||
      !fs.existsSync(rutaDesglose) ||
      !fs.existsSync(rutaMeta),
  )(
    'replica la variación interanual del último mes y cubre todos los ítems del catálogo',
    () => {
      const manufacturero = JSON.parse(
        fs.readFileSync(rutaManufacturero, 'utf8'),
      )
      const divisiones = JSON.parse(fs.readFileSync(rutaDivisiones, 'utf8'))
      const minero = JSON.parse(fs.readFileSync(rutaMinero, 'utf8'))
      const desglose = JSON.parse(fs.readFileSync(rutaDesglose, 'utf8'))
      const meta = JSON.parse(fs.readFileSync(rutaMeta, 'utf8'))

      expect(manufacturero[0].fecha).toBe('2016-01')
      expect(minero[0].fecha).toBe('2017-01')

      const ultimoMan = manufacturero.at(-1)
      const ultimoMin = minero.at(-1)
      expect(ultimoMan.fecha).toBe(meta.ultimoMes.manufacturero)
      expect(ultimoMin.fecha).toBe(meta.ultimoMes.minero)
      expect(Number.isFinite(ultimoMan.variacionInteranual)).toBe(true)
      expect(Number.isFinite(ultimoMin.variacionInteranual)).toBe(true)

      const manAnterior = manufacturero.find(
        fila => fila.fecha === mesAnteriorAnio(ultimoMan.fecha),
      )
      const minAnterior = minero.find(
        fila => fila.fecha === mesAnteriorAnio(ultimoMin.fecha),
      )
      const yoyMan = (ultimoMan.original / manAnterior.original - 1) * 100
      const yoyMin = (ultimoMin.original / minAnterior.original - 1) * 100
      expect(Math.abs(yoyMan - ultimoMan.variacionInteranual)).toBeLessThan(
        1e-9,
      )
      expect(Math.abs(yoyMin - ultimoMin.variacionInteranual)).toBeLessThan(
        1e-9,
      )

      if (ultimoMan.fecha === '2026-10') {
        expect(ultimoMan.variacionInteranual).toBe(-2.687873764546538)
      }
      if (ultimoMin.fecha === '2026-10') {
        expect(ultimoMin.variacionInteranual).toBe(8.820857389629055)
      }

      const idsMan = meta.manufacturero
        .filter(item => item.nivel !== 'general')
        .map(item => item.id)
      expect(idsMan.length).toBeGreaterThanOrEqual(16)
      const delUltimoMan = divisiones.filter(
        fila => fila.fecha === ultimoMan.fecha,
      )
      expect(delUltimoMan.map(fila => fila.divisionId).sort()).toEqual(
        [...idsMan].sort(),
      )

      const idsMin = meta.minero
        .filter(item => item.nivel !== 'general')
        .map(item => item.id)
      expect(idsMin.length).toBeGreaterThanOrEqual(10)
      const delUltimoMin = desglose.filter(
        fila => fila.fecha === ultimoMin.fecha,
      )
      expect(delUltimoMin.map(fila => fila.divisionId).sort()).toEqual(
        [...idsMin].sort(),
      )
    },
  )
})
