import { readFile } from 'node:fs/promises'
import { describe, expect, it, vi } from 'vitest'
import {
  extraerCanastas,
  extraerCrianza,
  extraerTablasCanastas,
} from '@/finanzas/indices/canastas/extraccion/extraerCanastas.js'

const canastas = JSON.parse(
  await readFile(new URL('./fixtures/canastas.json', import.meta.url), 'utf8'),
)
const crianza = JSON.parse(
  await readFile(new URL('./fixtures/crianza.json', import.meta.url), 'utf8'),
)

function respuesta(filas, status = 200) {
  return {
    ok: status === 200 || status === 206,
    status,
    json: async () => filas,
  }
}

describe('extracción de canastas INDEC', () => {
  it('omite la consulta si falta INDEC_API_KEY y no llama a la red', async () => {
    const fetchImpl = vi.fn()
    const resultado = await extraerTablasCanastas({ env: {}, fetchImpl })
    expect(resultado.omitido).toBe(true)
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('pagina CBA/CBT y no incluye el token en errores', async () => {
    const fetchImpl = vi.fn(async url => {
      const parsed = new URL(url)
      expect(parsed.pathname).toContain('valorizacion_canastas_cba_cbt')
      const offset = Number(parsed.searchParams.get('offset'))
      const pagina = canastas.slice(offset, offset + 2)
      return respuesta(
        pagina,
        offset + pagina.length < canastas.length ? 206 : 200,
      )
    })

    const filas = await extraerCanastas({
      token: 'secreto-de-prueba',
      fetchImpl,
      pageSize: 2,
    })

    expect(filas.length).toBe(canastas.length)
    expect(fetchImpl.mock.calls[0][1].headers.Authorization).toBe(
      'Bearer secreto-de-prueba',
    )
    expect(String(fetchImpl.mock.calls[1][0])).toContain('offset=2')
  })

  it('falla sin filtrar el token cuando INDEC responde 401', async () => {
    const fetchImpl = vi.fn(async () => respuesta({ message: 'no' }, 401))
    await expect(
      extraerCrianza({
        token: 'secreto-de-prueba',
        fetchImpl,
      }),
    ).rejects.toThrow(/INDEC API 401/)
    await expect(
      extraerCrianza({
        token: 'secreto-de-prueba',
        fetchImpl,
      }),
    ).rejects.not.toThrow(/secreto-de-prueba/)
  })
})
