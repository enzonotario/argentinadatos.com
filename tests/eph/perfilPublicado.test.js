import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { compararConSeries } from '@/eph/normalizacion/construirPerfil.js'

const base = path.resolve('datos/v1/eph/mercado-trabajo')
const ruta = id => path.join(base, id, 'index.json')
const leer = id => JSON.parse(fs.readFileSync(ruta(id), 'utf8'))

function sumasPorDimension(filas) {
  const sumas = new Map()
  for (const fila of filas) {
    const clave = `${fila.periodo} ${fila.dimension}`
    sumas.set(clave, (sumas.get(clave) || 0) + (fila.participacion ?? 0))
  }
  return sumas
}

describe.skipIf(!fs.existsSync(ruta('perfil')))(
  'published EPH labor profile',
  () => {
    it('matches the expected INDEC values', () => {
      const poblacion = leer('poblacion')
      const grupos = leer('grupos')
      const grupo = (periodo, id) =>
        grupos.find(f => f.periodo === periodo && f.grupo === id)

      expect(poblacion[0].periodo).toBe('2017-T1')
      expect(grupo('2026-T1', 'total')).toMatchObject({
        actividad: 48.6,
        empleo: 44.8,
        desocupacion: 7.8,
      })
      expect(grupo('2026-T3', 'total')).toMatchObject({
        actividad: 48.6,
        empleo: 44.6,
        desocupacion: 8.3,
      })
      expect(grupo('2026-T3', 'mujeres-14-29').desocupacion).toBe(17.5)
      expect(grupo('2026-T3', 'varones-30-64').desocupacion).toBe(5.2)

      const t3 = poblacion.find(f => f.periodo === '2026-T3')
      expect(t3.desocupada).toBe(1224.2)
      expect(t3.ocupada).toBe(13468.5)
      expect(poblacion.find(f => f.periodo === '2024-T1').poblacionTotal).toBe(
        29593,
      )

      const informalidad = leer('informalidad')
      expect(informalidad[0].periodo).toBe('2023-T4')
      const inf = informalidad.find(f => f.periodo === '2026-T3')
      expect(inf.tasaInformalidad).toBe(44.1)
      expect(inf.tasasPorCategoria.cuentaPropia).toBe(65)

      const busqueda = leer('desocupados').find(
        f => f.periodo === '2026-T3' && f.categoria === 'mas-1-anio',
      )
      expect(busqueda.participacion).toBe(32)
    })

    it('has shares that add up to about 100 in every dimension', () => {
      const desvios = []
      for (const id of ['ocupados', 'desocupados']) {
        for (const [clave, suma] of sumasPorDimension(leer(id))) {
          if (Math.abs(suma - 100) > 1) desvios.push(`${id} ${clave}: ${suma}`)
        }
      }
      expect(desvios).toEqual([])
    })

    it('agrees with the labor series for area 00', () => {
      const grupos = leer('grupos')
      const series = leer('series')
      const compartidos = new Set(
        series.filter(f => f.aglomeradoId === '00').map(f => f.periodo),
      )
      expect(grupos.some(f => compartidos.has(f.periodo))).toBe(true)
      expect(compararConSeries(grupos, series)).toEqual([])
    })
  },
)
