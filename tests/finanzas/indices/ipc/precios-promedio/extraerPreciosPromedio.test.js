import { describe, expect, it, vi } from 'vitest'
import { URL_PRECIOS_PROMEDIO_IPC } from '@/finanzas/indices/ipc/precios-promedio/catalogo.js'
import { extraerLibroPreciosPromedio } from '@/finanzas/indices/ipc/precios-promedio/extraccion/extraerPreciosPromedio.js'
import { libroPreciosPromedioFixture } from './fixtures/libro.js'

describe('extracción de precios promedio del IPC', () => {
  it('descarga el libro oficial', async () => {
    const libro = libroPreciosPromedioFixture()
    const fetchImpl = vi.fn(async url => {
      expect(url).toBe(URL_PRECIOS_PROMEDIO_IPC)
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'application/vnd.ms-excel' },
        arrayBuffer: async () =>
          libro.buffer.slice(
            libro.byteOffset,
            libro.byteOffset + libro.byteLength,
          ),
      }
    })

    const resultado = await extraerLibroPreciosPromedio({ fetchImpl })
    expect(resultado.url).toBe(URL_PRECIOS_PROMEDIO_IPC)
    expect(resultado.buffer.length).toBeGreaterThan(100)
  })
})
