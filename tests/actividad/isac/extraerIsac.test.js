import { describe, expect, it, vi } from 'vitest'
import { PAGINA_ISAC } from '@/actividad/isac/catalogo.js'
import {
  descubrirUrlIsac,
  extraerLibroIsac,
} from '@/actividad/isac/extraccion/extraerIsac.js'
import { htmlPaginaIsacFixture, libroIsacFixture } from './fixtures/libros.js'

function libroRespuesta(buffer) {
  return {
    ok: true,
    status: 200,
    headers: { get: () => 'application/vnd.ms-excel' },
    arrayBuffer: async () =>
      buffer.buffer.slice(
        buffer.byteOffset,
        buffer.byteOffset + buffer.byteLength,
      ),
  }
}

describe('extracción ISAC', () => {
  it('elige el XLS más reciente desde la página de construcción', async () => {
    const fetchImpl = vi.fn(async url => {
      if (url === PAGINA_ISAC) {
        return {
          ok: true,
          status: 200,
          text: async () => htmlPaginaIsacFixture(),
        }
      }
      throw new Error(`unexpected ${url}`)
    })

    await expect(descubrirUrlIsac({ fetchImpl })).resolves.toBe(
      'https://www.indec.gob.ar/ftp/cuadros/economia/sh_isac_2026.xls',
    )
  })

  it('descarga el libro y rechaza una respuesta HTML', async () => {
    const libro = libroIsacFixture()
    const fetchImpl = vi.fn(async url => {
      if (url === PAGINA_ISAC) {
        return {
          ok: true,
          status: 200,
          text: async () => htmlPaginaIsacFixture(),
        }
      }
      if (String(url).includes('sh_isac_2026.xls')) {
        return libroRespuesta(libro)
      }
      throw new Error(`unexpected ${url}`)
    })

    const resultado = await extraerLibroIsac({ fetchImpl })
    expect(resultado.url).toContain('sh_isac_2026.xls')
    expect(resultado.buffer.length).toBeGreaterThan(1000)

    const fetchHtml = vi.fn(async url => {
      if (url === PAGINA_ISAC) {
        return {
          ok: true,
          status: 200,
          text: async () => htmlPaginaIsacFixture(),
        }
      }
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'text/html' },
        arrayBuffer: async () => new ArrayBuffer(2000),
      }
    })
    await expect(extraerLibroIsac({ fetchImpl: fetchHtml })).rejects.toThrow(
      /HTML|fallback|ISAC|workbook/i,
    )
  })
})
