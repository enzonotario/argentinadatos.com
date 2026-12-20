import { describe, expect, it, vi } from 'vitest'
import {
  extraerExportaciones,
  extraerTablasComercioExterior,
} from '@/comercio-exterior/extraccion/extraerComercioExterior.js'

function respuesta(filas, status = 200) {
  return {
    ok: status === 200 || status === 206,
    status,
    json: async () => filas,
  }
}

describe('extracción de comercio exterior', () => {
  it('omite la consulta si falta INDEC_API_KEY y no llama a la red', async () => {
    const fetchImpl = vi.fn()
    const resultado = await extraerTablasComercioExterior({
      env: {},
      fetchImpl,
    })
    expect(resultado.omitido).toBe(true)
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('pide exportaciones por año, pagina y no filtra el token en errores', async () => {
    const fetchImpl = vi.fn(async url => {
      const parsed = new URL(url)
      expect(parsed.searchParams.get('Anio')).toBe('eq.2024')
      expect(parsed.searchParams.get('select')).toContain('valor_FOB')
      const offset = Number(parsed.searchParams.get('offset'))
      const filas = [
        { Anio: 2024, pais_cod: 'BR', valor_FOB: 1 },
        { Anio: 2024, pais_cod: 'US', valor_FOB: 2 },
        { Anio: 2024, pais_cod: 'CN', valor_FOB: 3 },
      ]
      const pagina = filas.slice(offset, offset + 2)
      return respuesta(
        pagina,
        offset + pagina.length < filas.length ? 206 : 200,
      )
    })

    const filas = await extraerExportaciones({
      token: 'secreto-de-prueba',
      fetchImpl,
      pageSize: 2,
      anios: [2024],
      concurrencia: 1,
    })

    expect(filas).toHaveLength(3)
    expect(fetchImpl.mock.calls[0][1].headers.Authorization).toBe(
      'Bearer secreto-de-prueba',
    )
  })

  it('falla sin incluir el token cuando INDEC responde 401', async () => {
    const fetchImpl = vi.fn(async () => respuesta({ message: 'no' }, 401))
    await expect(
      extraerExportaciones({
        token: 'secreto-de-prueba',
        fetchImpl,
        anios: [2024],
      }),
    ).rejects.toThrow(/INDEC API 401/)
    await expect(
      extraerExportaciones({
        token: 'secreto-de-prueba',
        fetchImpl,
        anios: [2024],
      }),
    ).rejects.not.toThrow(/secreto-de-prueba/)
  })
})
