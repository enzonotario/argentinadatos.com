import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import generacionIngresoComando from '@/actividad/generacion-ingreso/generacionIngreso.comando.js'
import { libroCgiFixture } from './fixtures/libro.js'

const almacen = vi.hoisted(() => new Map())
const estado = vi.hoisted(() => ({ fallar: null }))

vi.mock('@/utils/rutas.js', () => ({
  escribirRuta: (ruta, contenido) => {
    if (ruta === estado.fallar) return false
    almacen.set(ruta, contenido)
    return JSON.stringify(contenido)
  },
  existeRuta: ruta => almacen.has(ruta),
  leerRuta: ruta => almacen.get(ruta) ?? null,
}))

const RUTA = '/actividad/generacion-ingreso'
const extraer = async () => ({
  url: 'https://example.test/serie_cgi_10_26.xls',
  buffer: libroCgiFixture(),
})

describe('income generation command', () => {
  beforeEach(() => {
    almacen.clear()
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => vi.restoreAllMocks())

  it('writes metadata, jobs and income', async () => {
    await generacionIngresoComando({ extraer })
    expect([...almacen.keys()].sort()).toEqual([
      RUTA,
      `${RUTA}/ingresos`,
      `${RUTA}/puestos`,
    ])
  })

  it('isolates a parse failure and keeps previous data', async () => {
    const previo = { ultimoPeriodo: '2026-T1' }
    almacen.set(RUTA, previo)
    const resultado = await generacionIngresoComando({
      extraer: async () => ({
        buffer: libroCgiFixture(hojas => delete hojas.EEB),
      }),
    })
    expect(resultado.error).toMatch(/Missing sheet EEB/)
    expect(almacen.get(RUTA)).toBe(previo)
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining('Missing sheet EEB'),
    )
  })

  it('restores previous files when a write fails', async () => {
    const previo = [{ periodo: '2026-T1' }]
    almacen.set(`${RUTA}/puestos`, previo)
    estado.fallar = `${RUTA}/ingresos`
    const resultado = await generacionIngresoComando({ extraer })
    estado.fallar = null
    expect(resultado.error).toMatch(/Could not write/)
    expect(almacen.get(`${RUTA}/puestos`)).toBe(previo)
  })
})
