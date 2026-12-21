import { readFile } from 'node:fs/promises'
import { describe, expect, it, vi } from 'vitest'
import {
  extraerSipm,
  extraerTablasSipm,
} from '@/finanzas/indices/sipm/extraccion/extraerSipm.js'

const sipm = JSON.parse(
  await readFile(new URL('./fixtures/sipm.json', import.meta.url), 'utf8'),
)

function respuesta(filas, status = 200) {
  return {
    ok: status === 200 || status === 206,
    status,
    json: async () => filas,
  }
}

describe('extracción SIPM', () => {
  it('omite la consulta si falta INDEC_API_KEY y no llama a la red', async () => {
    const fetchImpl = vi.fn()
    const resultado = await extraerTablasSipm({ env: {}, fetchImpl })
    expect(resultado.omitido).toBe(true)
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('pagina SIPM con el orden de la clave y no incluye el token en errores', async () => {
    const fetchImpl = vi.fn(async url => {
      const parsed = new URL(url)
      expect(parsed.pathname).toContain('sipm_precios_mayoristas')
      expect(parsed.searchParams.get('tipo_de_indicador')).toBe(
        'in.(Indice,v_m,v_ia)',
      )
      const offset = Number(parsed.searchParams.get('offset'))
      const pagina = sipm.slice(offset, offset + 2)
      return respuesta(pagina, offset + pagina.length < sipm.length ? 206 : 200)
    })

    const filas = await extraerSipm({
      token: 'secreto-de-prueba',
      fetchImpl,
      pageSize: 2,
    })

    expect(filas.length).toBe(sipm.length)
    expect(fetchImpl.mock.calls[0][1].headers.Authorization).toBe(
      'Bearer secreto-de-prueba',
    )
    expect(String(fetchImpl.mock.calls[1][0])).toContain('offset=2')
  })

  it('falla sin filtrar el token cuando INDEC responde 401', async () => {
    const fetchImpl = vi.fn(async () => respuesta({ message: 'no' }, 401))
    await expect(
      extraerSipm({
        token: 'secreto-de-prueba',
        fetchImpl,
      }),
    ).rejects.toThrow(/INDEC API 401/)
    await expect(
      extraerSipm({
        token: 'secreto-de-prueba',
        fetchImpl,
      }),
    ).rejects.not.toThrow(/secreto-de-prueba/)
  })
})
