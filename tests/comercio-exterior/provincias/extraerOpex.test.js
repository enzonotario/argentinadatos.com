import { describe, expect, it, vi } from 'vitest'
import { PAGINA_OPEX } from '@/comercio-exterior/provincias/catalogo.js'
import {
  descubrirUrlsOpex,
  extraerLibrosOpex,
} from '@/comercio-exterior/provincias/extraccion/extraerOpex.js'
import {
  htmlPaginaOpexFixture,
  libroAnexoOpexFixture,
  libroProductosOpexFixture,
  libroRubrosOpexFixture,
  libroTotalesOpexFixture,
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

describe('extracción OPEX', () => {
  it('descubre los libros vigentes desde la página de INDEC', async () => {
    const fetchImpl = vi.fn(async url => {
      expect(url).toBe(PAGINA_OPEX)
      return {
        ok: true,
        status: 200,
        text: async () =>
          htmlPaginaOpexFixture({ anexo: 'opex_anexo_cuadros_15_03_27.xls' }),
      }
    })

    const urls = await descubrirUrlsOpex({ fetchImpl })
    expect(urls.anexo).toBe(
      'https://www.indec.gob.ar/ftp/cuadros/economia/opex_anexo_cuadros_15_03_27.xls',
    )
    expect(urls.provincias).toBe(
      'https://www.indec.gob.ar/ftp/cuadros/economia/sh_opex_regiones_economicas_provincias_1993_2025.xls',
    )
  })

  it('descarga los cuatro libros descubiertos', async () => {
    const libros = {
      provincias: libroTotalesOpexFixture(),
      rubros: libroRubrosOpexFixture(),
      productos: libroProductosOpexFixture(),
      anexo: libroAnexoOpexFixture(),
    }
    const fetchImpl = vi.fn(async url => {
      if (url === PAGINA_OPEX) {
        return {
          ok: true,
          status: 200,
          text: async () => htmlPaginaOpexFixture(),
        }
      }
      if (url.includes('provincias')) return respuestaLibro(libros.provincias)
      if (url.includes('grubros') && url.includes('regiones')) {
        return respuestaLibro(libros.rubros)
      }
      if (url.includes('principales')) return respuestaLibro(libros.productos)
      if (url.includes('anexo')) return respuestaLibro(libros.anexo)
      throw new Error(`unexpected ${url}`)
    })

    const extraido = await extraerLibrosOpex({ fetchImpl })
    expect(extraido.provincias.buffer.length).toBeGreaterThan(1000)
    expect(extraido.anexo.url).toContain('opex_anexo_cuadros_02_09_26.xls')
  })
})
