import { describe, expect, it, vi } from 'vitest'
import {
  MESES_CGI,
  PAGINA_CGI,
  PATRON_CGI,
  URL_BASE_CGI,
} from '@/actividad/generacion-ingreso/catalogo.js'
import {
  construirCgi,
  inconsistenciasCgi,
} from '@/actividad/generacion-ingreso/normalizacion/construirCgi.js'
import {
  parsearLibroCgi,
  valorCgi,
} from '@/actividad/generacion-ingreso/parseo/parsearCgi.js'
import { descubrirCuadroEph } from '@/eph/extraccion/extraerCuadrosEph.js'
import { libroCgiFixture } from './fixtures/libro.js'

describe('income generation parser', () => {
  it('maps quarters and leaves out annual totals', () => {
    const { puestos, ingresos, estados } = parsearLibroCgi(libroCgiFixture())
    expect([...new Set(puestos.map(f => f.periodo))]).toEqual([
      '2016-T4',
      '2026-T2',
    ])
    expect(puestos[0]).toMatchObject({
      sectorId: 'total',
      puestos: 22565.8,
      asalariadosRegistrados: 10879.69,
      asalariadosNoRegistrados: 5600.69,
      noAsalariados: 6085.42,
      horas: 1000,
      horasNoAsalariados: 200,
    })
    expect(ingresos[0].participacion.remuneracionAsalariados).toBe(42.94)
    expect(estados).toEqual([
      { anio: 2016, estado: 'definitivo' },
      { anio: 2026, estado: 'preliminar' },
    ])
    expect(puestos.some(f => f.sectorId === 'sin-distribuir')).toBe(false)
    expect(ingresos.some(f => f.sectorId === 'sin-distribuir')).toBe(true)
  })

  it('turns "///" into null and rejects unknown text', () => {
    expect(valorCgi('///')).toBeNull()
    expect(valorCgi(null)).toBeNull()
    expect(valorCgi(-1.23456)).toBe(-1.2346)
    expect(() => valorCgi('abc')).toThrow(/Unexpected value/)

    const parseado = parsearLibroCgi(libroCgiFixture())
    const l = parseado.puestos.find(f => f.sectorId === 'L')
    expect(l.noAsalariados).toBeNull()
    expect(inconsistenciasCgi(parseado)).toEqual([
      { periodo: '2016-T4', sectorId: 'L', campo: 'puestos' },
      { periodo: '2026-T2', sectorId: 'L', campo: 'puestos' },
    ])
  })

  it('fails on unknown headers and missing sectors', () => {
    expect(() =>
      parsearLibroCgi(
        libroCgiFixture(hojas => {
          hojas.Puestos[3][5] = 'Semestre'
        }),
      ),
    ).toThrow(/unresolved quarter header/)
    expect(() =>
      parsearLibroCgi(
        libroCgiFixture(hojas => {
          hojas.RTA.splice(6, 1)
        }),
      ),
    ).toThrow(/missing sector total/)
  })

  it('builds metadata with the latest totals', () => {
    const { meta } = construirCgi(parsearLibroCgi(libroCgiFixture()), {
      actualizado: '2026-12-28',
    })
    expect(meta.ultimoPeriodo).toBe('2026-T2')
    expect(meta.ultimo.puestos.map(f => f.sectorId)).toEqual([
      'total',
      'sector-publico',
      'excluido-sector-publico',
    ])
    expect(meta.sectores.find(s => s.id === 'M-publica').padre).toBe('M')
  })

  it('discovers the latest workbook under the economy folder', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      text: async () =>
        '<a href="/ftp/cuadros/economia/serie_cgi_07_26.xls"></a><a href="/ftp/cuadros/economia/serie_cgi_10_26.xls"></a>',
    }))
    const hallado = await descubrirCuadroEph({
      pagina: PAGINA_CGI,
      patron: PATRON_CGI,
      prefijo: 'serie_cgi',
      urlBase: URL_BASE_CGI,
      meses: MESES_CGI,
      fetchImpl,
    })
    expect(hallado.url).toBe(`${URL_BASE_CGI}/serie_cgi_10_26.xls`)
  })
})
