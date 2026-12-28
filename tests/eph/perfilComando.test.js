import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { perfilEphComando } from '@/eph/eph.comando.js'
import { libroPerfilFixture } from './fixtures/perfil.js'

const almacen = vi.hoisted(() => new Map())

vi.mock('@/utils/rutas.js', () => ({
  escribirRuta: vi.fn((ruta, contenido) => {
    almacen.set(ruta, contenido)
    return JSON.stringify(contenido)
  }),
  existeRuta: ruta => almacen.has(ruta),
  leerRuta: ruta => almacen.get(ruta) ?? null,
}))

const RUTA = '/eph/mercado-trabajo/perfil'

describe('EPH labor profile command', () => {
  beforeEach(() => {
    almacen.clear()
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => vi.restoreAllMocks())

  it('writes every profile resource', async () => {
    const extraer = async () => ({
      archivo: 'cuadros_tasas_indicadores_eph_12_26.xls',
      url: 'https://example.test/perfil.xls',
      buffer: libroPerfilFixture(),
    })
    await perfilEphComando({ extraer, ahora: new Date('2026-12-28') })
    expect([...almacen.keys()].sort()).toEqual(
      [
        'desocupados',
        'grupos',
        'informalidad',
        'ocupados',
        'perfil',
        'poblacion',
      ].map(id => `/eph/mercado-trabajo/${id}`),
    )
    expect(almacen.get(RUTA).fuenteUrl).toBe('https://example.test/perfil.xls')
  })

  it('keeps the previous data and logs the error when the source fails', async () => {
    const previo = { ultimoPeriodo: '2026-T2' }
    almacen.set(RUTA, previo)
    const resultado = await perfilEphComando({
      extraer: async () => {
        throw new Error('INDEC down')
      },
    })
    expect(resultado).toEqual({ error: 'INDEC down' })
    expect(almacen.get(RUTA)).toBe(previo)
    expect(almacen.size).toBe(1)
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining('INDEC down'),
    )
  })

  it('does not overwrite newer published data with an older workbook', async () => {
    const previo = { ultimoPeriodo: '2026-T4' }
    almacen.set(RUTA, previo)
    const resultado = await perfilEphComando({
      extraer: async () => ({ buffer: libroPerfilFixture() }),
    })
    expect(resultado.error).toMatch(/older than published/)
    expect(almacen.get(RUTA)).toBe(previo)
  })
})
