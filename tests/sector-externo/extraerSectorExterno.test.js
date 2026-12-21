import { describe, expect, it, vi } from 'vitest'
import { PAGINA_SECTOR_EXTERNO } from '@/sector-externo/catalogo.js'
import {
  descubrirUrlsSectorExterno,
  extraerLibroSectorExterno,
} from '@/sector-externo/extraccion/extraerSectorExterno.js'
import {
  htmlPaginaSectorExternoFixture,
  libroCinFixture,
} from './fixtures/libros.js'

function respuestaLibro(buffer) {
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

describe('extracción sector externo', () => {
  it('elige el anexo CIN más reciente desde la página de INDEC', async () => {
    const fetchImpl = vi.fn(async url => {
      expect(url).toBe(PAGINA_SECTOR_EXTERNO)
      return {
        ok: true,
        status: 200,
        text: async () => htmlPaginaSectorExternoFixture(),
      }
    })

    const urls = await descubrirUrlsSectorExterno({ fetchImpl })
    expect(urls.cin).toBe(
      'https://www.indec.gob.ar/ftp/cuadros/economia/cin_II_2026.xls',
    )
  })

  it('descarga el libro descubierto', async () => {
    const libro = libroCinFixture()
    const fetchImpl = vi.fn(async url => {
      if (url === PAGINA_SECTOR_EXTERNO) {
        return {
          ok: true,
          status: 200,
          text: async () => htmlPaginaSectorExternoFixture(),
        }
      }
      if (url.includes('cin_II_2026.xls')) return respuestaLibro(libro)
      throw new Error(`unexpected ${url}`)
    })

    const extraido = await extraerLibroSectorExterno({ fetchImpl })
    expect(extraido.cin.buffer.length).toBeGreaterThan(1000)
    expect(extraido.urls.cin).toContain('cin_II_2026.xls')
  })
})
