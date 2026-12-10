import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/log.js', () => ({
  logGrupo: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() }),
  logError: vi.fn(),
}))

const { extraerDolares } =
  await import('@/cotizaciones/extraccion/extraerDolares.js')
const { extraerCotizaciones } =
  await import('@/cotizaciones/extraccion/extraerCotizaciones.js')

describe('extraerDolares', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('devuelve una lista vacía si la API no devuelve cotizaciones', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ json: () => Promise.resolve([]) }),
    )

    await expect(extraerDolares()).resolves.toEqual([])
  })
})

describe('extraerCotizaciones', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('devuelve una lista vacía si ninguna moneda trae cotización', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ json: () => Promise.resolve([]) }),
    )

    await expect(extraerCotizaciones()).resolves.toEqual([])
  })
})
