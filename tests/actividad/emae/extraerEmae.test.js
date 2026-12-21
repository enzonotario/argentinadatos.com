import { readFile } from 'node:fs/promises'
import { describe, expect, it, vi } from 'vitest'
import {
  CUADRO_EMAE_SECTORES_XLS,
  CUADRO_EMAE_XLS,
  PAGINA_EMAE,
} from '@/actividad/emae/catalogo.js'
import {
  extraerEmaeGeneral,
  extraerEmaeSectores,
  extraerLibrosEmae,
  extraerTablasEmae,
} from '@/actividad/emae/extraccion/extraerEmae.js'
import {
  htmlPaginaEmaeFixture,
  libroEmaeGeneralFixture,
  libroEmaeSectoresFixture,
} from './fixtures/libros.js'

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

function libroRespuesta(buffer) {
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

describe('extracción EMAE', () => {
  it('omite la consulta API si falta INDEC_API_KEY y no llama a la red', async () => {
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

  it('descubre y parsea las planillas xls de nivel general y sectores', async () => {
    const generalXls = libroEmaeGeneralFixture()
    const sectoresXls = libroEmaeSectoresFixture()
    expect(generalXls.length).toBeGreaterThan(1000)
    expect(sectoresXls.length).toBeGreaterThan(1000)

    const fetchImpl = vi.fn(async url => {
      if (url === PAGINA_EMAE) {
        return {
          ok: true,
          status: 200,
          text: async () => htmlPaginaEmaeFixture(),
        }
      }
      if (String(url).includes('sh_emae_mensual_base2004.xls')) {
        return libroRespuesta(generalXls)
      }
      if (String(url).includes('sh_emae_actividad_base2004.xls')) {
        return libroRespuesta(sectoresXls)
      }
      throw new Error(`unexpected ${url}`)
    })

    const resultado = await extraerLibrosEmae({ fetchImpl })
    expect(resultado.urls.general).toContain('sh_emae_mensual_base2004.xls')
    expect(resultado.urls.sectores).toContain('sh_emae_actividad_base2004.xls')
    expect(resultado.general.at(-1).fecha).toBe('2026-10')
    expect(resultado.sectores.some(fila => fila.fecha === '2026-10')).toBe(true)
    expect(resultado.errores).toEqual([])
  })

  it('usa las URL conocidas si la página HTML falla y registra el error de un libro inválido', async () => {
    const fetchImpl = vi.fn(async url => {
      if (url === PAGINA_EMAE) {
        throw new Error('page down')
      }
      if (url === CUADRO_EMAE_XLS || url === CUADRO_EMAE_SECTORES_XLS) {
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'text/html' },
          arrayBuffer: async () => new ArrayBuffer(2000),
        }
      }
      throw new Error(`unexpected ${url}`)
    })

    const resultado = await extraerLibrosEmae({ fetchImpl })
    expect(resultado.general).toBeNull()
    expect(resultado.sectores).toBeNull()
    expect(resultado.errores.join(' ')).toMatch(/HTML/)
  })
})
