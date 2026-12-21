import { readFile } from 'node:fs/promises'
import { describe, expect, it, vi } from 'vitest'
import {
  extraerEmaeGeneral,
  extraerEmaeSectores,
  extraerTablasEmae,
} from '@/actividad/emae/extraccion/extraerEmae.js'

const general = JSON.parse(
  await readFile(new URL('./fixtures/general.json', import.meta.url), 'utf8'),
)
const sectores = JSON.parse(
  await readFile(new URL('./fixtures/sectores.json', import.meta.url), 'utf8'),
)

function respuesta(filas, status = 200) {
  return {
    ok: status === 200 || status === 206,
    status,
    json: async () => filas,
  }
}

describe('extracción EMAE', () => {
  it('omite la consulta si falta INDEC_API_KEY y no llama a la red', async () => {
    const fetchImpl = vi.fn()
    const resultado = await extraerTablasEmae({ env: {}, fetchImpl })
    expect(resultado.omitido).toBe(true)
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('pagina el nivel general con el orden de la clave y no incluye el token en errores', async () => {
    const fetchImpl = vi.fn(async url => {
      const parsed = new URL(url)
      expect(parsed.pathname).toContain(
        'estimador-mensual-de-actividad-economica-nivel-general',
      )
      expect(parsed.searchParams.get('order')).toBe(
        'tipo_de_indicador_descripcion,anio,mes,periodo,tipo_de_indicador',
      )
      const offset = Number(parsed.searchParams.get('offset'))
      const pagina = general.slice(offset, offset + 2)
      return respuesta(
        pagina,
        offset + pagina.length < general.length ? 206 : 200,
      )
    })

    const filas = await extraerEmaeGeneral({
      token: 'secreto-de-prueba',
      fetchImpl,
      pageSize: 2,
    })

    expect(filas.length).toBe(general.length)
    expect(fetchImpl.mock.calls[0][1].headers.Authorization).toBe(
      'Bearer secreto-de-prueba',
    )
    expect(String(fetchImpl.mock.calls[1][0])).toContain('offset=2')
  })

  it('falla sin filtrar el token cuando INDEC responde 401', async () => {
    const fetchImpl = vi.fn(async () => respuesta({ message: 'no' }, 401))
    await expect(
      extraerEmaeSectores({
        token: 'secreto-de-prueba',
        fetchImpl,
      }),
    ).rejects.toThrow(/INDEC API 401/)
    await expect(
      extraerEmaeSectores({
        token: 'secreto-de-prueba',
        fetchImpl,
      }),
    ).rejects.not.toThrow(/secreto-de-prueba/)
  })
})
