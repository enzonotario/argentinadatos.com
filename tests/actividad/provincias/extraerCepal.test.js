import { describe, expect, it, vi } from 'vitest'
import { URL_CEPAL_VAB } from '@/actividad/provincias/catalogo.js'
import { extraerLibroCepal } from '@/actividad/provincias/extraccion/extraerCepal.js'
import { libroCepalFixture } from './fixtures/libro.js'

function respuestaLibro(buffer) {
  return {
    ok: true,
    status: 200,
    headers: {
      get: () =>
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    },
    arrayBuffer: async () =>
      buffer.buffer.slice(
        buffer.byteOffset,
        buffer.byteOffset + buffer.byteLength,
      ),
  }
}

describe('extracción CEPAL VAB', () => {
  it('descarga el libro con un User-Agent de navegador', async () => {
    const buffer = libroCepalFixture()
    const fetchImpl = vi.fn(async (url, opciones) => {
      expect(url).toBe(URL_CEPAL_VAB)
      expect(opciones.headers['User-Agent']).toMatch(/Mozilla\/5.0/)
      return respuestaLibro(buffer)
    })

    const extraido = await extraerLibroCepal({ fetchImpl })
    expect(extraido.url).toBe(URL_CEPAL_VAB)
    expect(extraido.buffer.length).toBeGreaterThan(100)
  })
})
