import { describe, expect, it, vi } from 'vitest'
import { PAGINA_EOH, PAGINA_ETI } from '@/turismo/catalogo.js'
import { descubrirUrlsTurismo } from '@/turismo/extraccion/extraerTurismo.js'
import {
  htmlPaginaEohFixture,
  htmlPaginaEtiFixture,
} from './fixtures/libros.js'

describe('extracción turismo', () => {
  it('descubre zips anuales y series vigentes desde las páginas de INDEC', async () => {
    const fetchImpl = vi.fn(async url => {
      if (url === PAGINA_EOH) {
        return {
          ok: true,
          status: 200,
          text: async () => htmlPaginaEohFixture(),
        }
      }
      if (url === PAGINA_ETI) {
        return {
          ok: true,
          status: 200,
          text: async () => htmlPaginaEtiFixture(),
        }
      }
      throw new Error(`unexpected ${url}`)
    })

    const urls = await descubrirUrlsTurismo({ fetchImpl })
    expect(urls.eohZips.map(item => item.anio)).toEqual([2024, 2025])
    expect(urls.eohZips.at(-1).url).toBe(
      'https://www.indec.gob.ar/ftp/cuadros/economia/EOH_cuadros_dic25.zip',
    )
    expect(urls.etiEzeizaMensual).toBe(
      'https://www.indec.gob.ar/ftp/cuadros/economia/series_mensual_aeroparque_ezeiza_2026.xlsx',
    )
    expect(urls.etiGastosMensual).toContain('eti25_serie_gastos_mensual.xlsx')
  })
})
