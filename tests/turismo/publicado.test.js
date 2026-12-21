import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const rutaRegiones = path.resolve(
  'datos/v1/turismo/hoteleria/regiones/index.json',
)
const rutaDestinos = path.resolve(
  'datos/v1/turismo/hoteleria/destinos/index.json',
)
const rutaInternacional = path.resolve(
  'datos/v1/turismo/internacional/index.json',
)
const rutaMeta = path.resolve('datos/v1/turismo/meta/index.json')

describe('turismo publicado', () => {
  it.skipIf(
    !fs.existsSync(rutaRegiones) ||
      !fs.existsSync(rutaDestinos) ||
      !fs.existsSync(rutaInternacional) ||
      !fs.existsSync(rutaMeta),
  )(
    'cubre el último mes, suma regiones al total y deja ids aptos para URL',
    () => {
      const regiones = JSON.parse(fs.readFileSync(rutaRegiones, 'utf8'))
      const destinos = JSON.parse(fs.readFileSync(rutaDestinos, 'utf8'))
      const internacional = JSON.parse(
        fs.readFileSync(rutaInternacional, 'utf8'),
      )
      const meta = JSON.parse(fs.readFileSync(rutaMeta, 'utf8'))

      expect(regiones[0].fecha).toBe(meta.cobertura.hoteleriaRegiones.desde)
      expect(destinos[0].fecha).toBe(meta.cobertura.hoteleriaDestinos.desde)
      expect(internacional[0].fecha <= meta.cobertura.internacional.desde).toBe(
        true,
      )

      const ultimoEoh = meta.ultimoMes.hoteleriaRegiones
      expect(regiones.some(fila => fila.fecha === ultimoEoh)).toBe(true)
      expect(destinos.some(fila => fila.fecha === ultimoEoh)).toBe(true)
      expect(
        internacional.some(fila => fila.fecha === meta.ultimoMes.internacional),
      ).toBe(true)

      const meses = [...new Set(regiones.map(fila => fila.fecha))]
      let mesesComparados = 0
      for (const mes of meses) {
        const delMes = regiones.filter(fila => fila.fecha === mes)
        const total = delMes.find(fila => fila.regionId === 'total')
        const regionesMes = delMes.filter(fila => fila.regionId !== 'total')
        if (
          !total ||
          total.viajeros == null ||
          regionesMes.some(fila => fila.viajeros == null)
        ) {
          continue
        }
        const suma = regionesMes.reduce(
          (acc, fila) => acc + (fila.viajeros || 0),
          0,
        )
        expect(Math.abs(total.viajeros - suma)).toBeLessThanOrEqual(20)
        mesesComparados++
      }
      expect(mesesComparados).toBeGreaterThan(0)
      expect(destinos.some(fila => fila.destinoId === 'caba')).toBe(true)

      for (const fila of destinos.slice(0, 20)) {
        expect(fila.destinoId).toMatch(/^[a-z0-9-]+$/)
      }
      expect(
        destinos.some(
          fila => fila.provinciaId && /^\d{2}$/.test(fila.provinciaId),
        ),
      ).toBe(true)

      const bytes = [
        rutaRegiones,
        rutaDestinos,
        rutaInternacional,
        rutaMeta,
      ].map(ruta => fs.statSync(ruta).size)
      for (const size of bytes) {
        expect(size).toBeLessThan(2_000_000)
      }
    },
  )
})
