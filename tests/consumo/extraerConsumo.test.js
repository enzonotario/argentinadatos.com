import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import {
  URL_SERIE_AUTOSERVICIOS,
  URL_SERIE_SUPERMERCADOS,
} from '@/consumo/catalogo.js'
import { extraerLibrosConsumo } from '@/consumo/extraccion/extraerConsumo.js'
import {
  libroAutoserviciosFixture,
  libroSupermercadosFixture,
} from './fixtures/libros.js'

describe('extracción de series de consumo INDEC', () => {
  it('descarga los dos libros oficiales', async () => {
    const supermercados = libroSupermercadosFixture()
    const autoservicios = libroAutoserviciosFixture()
    const fetchImpl = vi.fn(async url => {
      const cuerpo =
        url === URL_SERIE_SUPERMERCADOS ? supermercados : autoservicios
      return {
        ok: true,
        status: 200,
        arrayBuffer: async () =>
          cuerpo.buffer.slice(
            cuerpo.byteOffset,
            cuerpo.byteOffset + cuerpo.byteLength,
          ),
      }
    })
    const cacheDir = await mkdtemp(join(tmpdir(), 'consumo-'))
    const libros = await extraerLibrosConsumo({ fetchImpl, cacheDir })

    expect(fetchImpl).toHaveBeenCalledTimes(2)
    expect(libros.supermercados.url).toBe(URL_SERIE_SUPERMERCADOS)
    expect(libros.autoservicios.url).toBe(URL_SERIE_AUTOSERVICIOS)
    expect(libros.supermercados.buffer.length).toBeGreaterThan(1000)
    expect(libros.autoservicios.buffer.subarray(0, 2).toString()).toBe('PK')
  })
})
