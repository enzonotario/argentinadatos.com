import { readFile } from 'node:fs/promises'
import { describe, expect, it, vi } from 'vitest'
import {
  extraerIpc,
  extraerSalarios,
  extraerTablasIpc,
} from '@/finanzas/indices/ipc/extraccion/extraerIpc.js'

const ipc = JSON.parse(
  await readFile(new URL('./fixtures/ipc.json', import.meta.url), 'utf8'),
)
const salarios = JSON.parse(
  await readFile(new URL('./fixtures/salarios.json', import.meta.url), 'utf8'),
)

function respuesta(filas, status = 200) {
  return {
    ok: status === 200 || status === 206,
    status,
    json: async () => filas,
  }
}

describe('extracción IPC y salarios', () => {
  it('omite la consulta si falta INDEC_API_KEY y no llama a la red', async () => {
    const fetchImpl = vi.fn()
    const resultado = await extraerTablasIpc({ env: {}, fetchImpl })
    expect(resultado.omitido).toBe(true)
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('pagina IPC con filtro de series y no incluye el token en errores', async () => {
    const fetchImpl = vi.fn(async url => {
      const parsed = new URL(url)
      expect(parsed.searchParams.get('tipo_de_indicador')).toBe(
        'in.(Indice,v_m,v_ia,v_acum)',
      )
      const offset = Number(parsed.searchParams.get('offset'))
      const pagina = ipc.slice(offset, offset + 2)
      return respuesta(pagina, offset + pagina.length < ipc.length ? 206 : 200)
    })

    const filas = await extraerIpc({
      token: 'secreto-de-prueba',
      fetchImpl,
      pageSize: 2,
    })

    expect(filas.length).toBe(ipc.length)
    expect(fetchImpl.mock.calls[0][1].headers.Authorization).toBe(
      'Bearer secreto-de-prueba',
    )
    expect(String(fetchImpl.mock.calls[1][0])).toContain('offset=2')
  })

  it('falla sin filtrar el token cuando INDEC responde 401', async () => {
    const fetchImpl = vi.fn(async () => respuesta({ message: 'no' }, 401))
    await expect(
      extraerSalarios({
        token: 'secreto-de-prueba',
        fetchImpl,
      }),
    ).rejects.toThrow(/INDEC API 401/)
    await expect(
      extraerSalarios({
        token: 'secreto-de-prueba',
        fetchImpl,
      }),
    ).rejects.not.toThrow(/secreto-de-prueba/)
  })
})
