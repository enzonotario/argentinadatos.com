import { readFile } from 'node:fs/promises'
import { describe, expect, it, vi } from 'vitest'
import {
  extraerIpiManufacturero,
  extraerIpiMinero,
  extraerTablasIpi,
} from '@/actividad/ipi/extraccion/extraerIpi.js'

const manufacturero = JSON.parse(
  await readFile(
    new URL('./fixtures/manufacturero.json', import.meta.url),
    'utf8',
  ),
)
const minero = JSON.parse(
  await readFile(new URL('./fixtures/minero.json', import.meta.url), 'utf8'),
)

function respuesta(filas, status = 200) {
  return {
    ok: status === 200 || status === 206,
    status,
    json: async () => filas,
  }
}

describe('extracción IPI', () => {
  it('omite la consulta si falta INDEC_API_KEY y no llama a la red', async () => {
    const fetchImpl = vi.fn()
    const resultado = await extraerTablasIpi({ env: {}, fetchImpl })
    expect(resultado.omitido).toBe(true)
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('pagina el IPI manufacturero con el orden de la clave y no incluye el token en errores', async () => {
    const fetchImpl = vi.fn(async url => {
      const parsed = new URL(url)
      expect(parsed.pathname).toContain('ipi_manufacturero')
      expect(parsed.searchParams.get('order')).toBe(
        'periodo,indicador,cuadro_web,codigo_CLaNAE_2004,descripcion,serie,tipo_de_indicador',
      )
      const offset = Number(parsed.searchParams.get('offset'))
      const pagina = manufacturero.slice(offset, offset + 2)
      return respuesta(
        pagina,
        offset + pagina.length < manufacturero.length ? 206 : 200,
      )
    })

    const filas = await extraerIpiManufacturero({
      token: 'secreto-de-prueba',
      fetchImpl,
      pageSize: 2,
    })

    expect(filas.length).toBe(manufacturero.length)
    expect(fetchImpl.mock.calls[0][1].headers.Authorization).toBe(
      'Bearer secreto-de-prueba',
    )
    expect(String(fetchImpl.mock.calls[1][0])).toContain('offset=2')
  })

  it('pide solo los cuadros de índice del IPI minero', async () => {
    const fetchImpl = vi.fn(async url => {
      const parsed = new URL(url)
      expect(parsed.pathname).toContain('ipi_minero')
      expect(parsed.searchParams.get('cuadro_web')).toBe(
        'in.(Cuadro 1,Cuadro 2,Cuadro 3,Cuadro 4)',
      )
      return respuesta(minero)
    })

    const filas = await extraerIpiMinero({
      token: 'secreto-de-prueba',
      fetchImpl,
    })
    expect(filas.length).toBe(minero.length)
  })

  it('falla sin filtrar el token cuando INDEC responde 401', async () => {
    const fetchImpl = vi.fn(async () => respuesta({ message: 'no' }, 401))
    await expect(
      extraerIpiMinero({
        token: 'secreto-de-prueba',
        fetchImpl,
      }),
    ).rejects.toThrow(/INDEC API 401/)
    await expect(
      extraerIpiMinero({
        token: 'secreto-de-prueba',
        fetchImpl,
      }),
    ).rejects.not.toThrow(/secreto-de-prueba/)
  })
})
