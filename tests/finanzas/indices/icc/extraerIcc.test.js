import { readFile } from 'node:fs/promises'
import { describe, expect, it, vi } from 'vitest'
import {
  extraerIcc,
  extraerTablasIcc,
} from '@/finanzas/indices/icc/extraccion/extraerIcc.js'

const icc = JSON.parse(
  await readFile(new URL('./fixtures/icc.json', import.meta.url), 'utf8'),
)

function respuesta(filas, status = 200) {
  return {
    ok: status === 200 || status === 206,
    status,
    json: async () => filas,
  }
}

describe('extracción ICC', () => {
  it('omite la consulta si falta INDEC_API_KEY y no llama a la red', async () => {
    const fetchImpl = vi.fn()
    const resultado = await extraerTablasIcc({ env: {}, fetchImpl })
    expect(resultado.omitido).toBe(true)
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('pagina ICC con filtro de niveles e indicadores y no incluye el token', async () => {
    const fetchImpl = vi.fn(async url => {
      const parsed = new URL(url)
      expect(parsed.pathname).toContain('icc_precios_construccion')
      expect(parsed.searchParams.get('tipo_de_indicador')).toBe(
        'in.(Indice,v_m,v_ia)',
      )
      expect(parsed.searchParams.get('nivel')).toBe(
        'in.(Nivel general,Capitulo,Grupo,Ítems,Producto)',
      )
      const offset = Number(parsed.searchParams.get('offset'))
      const pagina = icc.slice(offset, offset + 2)
      return respuesta(pagina, offset + pagina.length < icc.length ? 206 : 200)
    })

    const filas = await extraerIcc({
      token: 'secreto-de-prueba',
      fetchImpl,
      pageSize: 2,
    })

    expect(filas.length).toBe(icc.length)
    expect(fetchImpl.mock.calls[0][1].headers.Authorization).toBe(
      'Bearer secreto-de-prueba',
    )
  })

  it('falla sin filtrar el token cuando INDEC responde 401', async () => {
    const fetchImpl = vi.fn(async () => respuesta({ message: 'no' }, 401))
    await expect(
      extraerIcc({
        token: 'secreto-de-prueba',
        fetchImpl,
      }),
    ).rejects.toThrow(/INDEC API 401/)
    await expect(
      extraerIcc({
        token: 'secreto-de-prueba',
        fetchImpl,
      }),
    ).rejects.not.toThrow(/secreto-de-prueba/)
  })
})
