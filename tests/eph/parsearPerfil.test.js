import { describe, expect, it } from 'vitest'
import { PATRON_CUADRO_PERFIL } from '@/eph/catalogo.js'
import { elegirCuadroMasReciente } from '@/eph/extraccion/extraerCuadrosEph.js'
import {
  compararConSeries,
  construirPerfil,
} from '@/eph/normalizacion/construirPerfil.js'
import { columnasTrimestreEstrictas } from '@/eph/parseo/columnasTrimestre.js'
import { parsearLibroPerfil, valorPerfil } from '@/eph/parseo/parsearPerfil.js'
import { libroPerfilFixture } from './fixtures/perfil.js'

describe('EPH labor profile parser', () => {
  it('maps header columns to quarters across separators and markers', () => {
    const { columnas } = columnasTrimestreEstrictas(
      [
        ['Título'],
        [null, null, 'Año 2021\t\t', null, null, 'Año 2026'],
        [null, null, '3° trimestre (1)', '4º trimestre', null, '3° trimestre*'],
      ],
      'test',
    )
    expect(columnas.map(c => [c.indice, c.periodo])).toEqual([
      [2, '2021-T3'],
      [3, '2021-T4'],
      [5, '2026-T3'],
    ])
  })

  it('fails on unresolved or out-of-order headers', () => {
    expect(() =>
      columnasTrimestreEstrictas(
        [
          [null, 'Año 2020'],
          [null, '1° trimestre', '5° trimestre'],
        ],
        'test',
      ),
    ).toThrow(/unresolved quarter header/)
    expect(() =>
      columnasTrimestreEstrictas(
        [
          [null, 'Año 2020', 'Año ?'],
          [null, '1° trimestre', '1° trimestre'],
        ],
        'test',
      ),
    ).toThrow(/unresolved year header/)
    expect(() =>
      columnasTrimestreEstrictas(
        [
          [null, 'Año 2020'],
          [null, '4° trimestre', '1° trimestre'],
        ],
        'test',
      ),
    ).toThrow(/out of order/)
  })

  it('treats "-" as zero and blank or "///" as null', () => {
    expect(valorPerfil('-')).toBe(0)
    expect(valorPerfil(null)).toBeNull()
    expect(valorPerfil(' ')).toBeNull()
    expect(valorPerfil('///')).toBeNull()
    expect(valorPerfil('29.593')).toBe(29593)
    expect(valorPerfil(8.26)).toBe(8.3)
    expect(() => valorPerfil('n/d')).toThrow(/Unexpected value/)
  })

  it('resolves repeated labels by their block heading', () => {
    const perfil = parsearLibroPerfil(libroPerfilFixture())
    const mujeres = perfil.grupos.find(
      f => f.periodo === '2026-T3' && f.grupo === 'mujeres',
    )
    expect(mujeres).toMatchObject({
      actividad: 52.5,
      empleo: 47.7,
      desocupacion: 9.1,
    })

    const nsNr = perfil.desocupados.filter(
      f => f.periodo === '2026-T3' && f.categoria === 'ns-nr',
    )
    expect(nsNr.map(f => [f.dimension, f.participacion])).toEqual([
      ['tiempo-busqueda', 0],
      ['tipo-desocupado', 0],
      ['categoria-ocupacional', 1],
      ['tipo-establecimiento', 1],
    ])

    const informalidad = perfil.informalidad.at(-1)
    expect(informalidad.composicionEmpleo.formal.asalariado).toBe(19.8)
    expect(informalidad.composicionEmpleo.informal.asalariado).toBe(11.8)
    expect(
      informalidad.composicionEmpleo.formal.trabajadorFamiliarSinRemuneracion,
    ).toBe(0)
  })

  it('parses the expected 2026-T3 values and keeps unpublished cells null', () => {
    const perfil = parsearLibroPerfil(libroPerfilFixture())
    const ultimo = perfil.poblacion.at(-1)
    expect(perfil.poblacion.map(f => f.periodo)).toEqual(['2017-T1', '2026-T3'])
    expect(perfil.poblacion[0].ocupadaInformal).toBeNull()
    expect(ultimo).toMatchObject({
      anio: 2026,
      trimestre: 3,
      ocupada: 13468.5,
      desocupada: 1224.2,
      tasas: { actividad: 48.6, empleo: 44.6, desocupacion: 8.3 },
      presion: { total: 30.6 },
    })

    const grupo = id =>
      perfil.grupos.find(f => f.periodo === '2026-T3' && f.grupo === id)
    expect(grupo('mujeres-14-29').desocupacion).toBe(17.5)
    expect(grupo('varones-30-64').desocupacion).toBe(5.2)

    const informalidad = perfil.informalidad.at(-1)
    expect(perfil.informalidad[0].periodo).toBe('2023-T4')
    expect(informalidad.tasaInformalidad).toBe(44.1)
    expect(informalidad.tasasPorCategoria.cuentaPropia).toBe(65)

    const busqueda = perfil.desocupados.find(
      f => f.periodo === '2026-T3' && f.categoria === 'mas-1-anio',
    )
    expect(busqueda).toMatchObject({ participacion: 32, tasa: 2.7 })

    const rango = perfil.desocupados.find(
      f => f.periodo === '2026-T3' && f.categoria === '3-6-meses',
    )
    expect(rango).toMatchObject({ participacion: 15.6, tasa: 1.3 })

    const jubilatorio = perfil.ocupados.find(
      f =>
        f.periodo === '2026-T3' && f.categoria === 'con-descuento-jubilatorio',
    )
    expect(jubilatorio).toMatchObject({ participacion: 62.7, tasa: null })
  })

  it('fails on unknown or missing rows', () => {
    expect(() =>
      parsearLibroPerfil(
        libroPerfilFixture(hojas => {
          hojas['Cuadro 1.1'][5][0] = 'Otra tasa'
        }),
      ),
    ).toThrow(/unknown row "Otra tasa"/)
    expect(() =>
      parsearLibroPerfil(
        libroPerfilFixture(hojas => {
          hojas['Cuadro 1.1'].splice(5, 1)
        }),
      ),
    ).toThrow(/missing row tabla\/actividad/)
  })

  it('builds metadata with coverage and clean catalog names', () => {
    const { meta } = construirPerfil(parsearLibroPerfil(libroPerfilFixture()), {
      actualizado: '2026-12-28',
      fuenteUrl: 'https://example.test/libro.xls',
    })
    expect(meta.ultimoPeriodo).toBe('2026-T3')
    expect(meta.periodosProvisorios).toEqual(['2026-T3'])
    expect(meta.cobertura.ocupados).toEqual({
      desde: '2017-T1',
      hasta: '2026-T3',
    })
    expect(meta.cobertura.informalidad.desde).toBe('2023-T4')
    expect(JSON.stringify(meta.dimensiones)).not.toMatch(/\(\d+\)/)
    expect(meta.notas.length).toBeGreaterThan(0)
  })

  it('lists mismatches against the published labor series', () => {
    const grupos = [
      {
        periodo: '2026-T1',
        grupo: 'total',
        actividad: 48.6,
        empleo: 44.8,
        desocupacion: 7.8,
      },
    ]
    const series = [
      {
        aglomeradoId: '00',
        periodo: '2026-T1',
        actividad: 48.2,
        empleo: 44.8,
        desocupacion: 7.8,
      },
    ]
    expect(compararConSeries(grupos, series)).toEqual([
      { periodo: '2026-T1', campo: 'actividad', perfil: 48.6, series: 48.2 },
    ])
  })

  it('discovers the latest profile workbook', () => {
    const html =
      'cuadros_eph_informe_12_26.xls cuadros_tasas_indicadores_eph_09_26.xls cuadros_tasas_indicadores_eph_12_26.xls'
    expect(elegirCuadroMasReciente(html, PATRON_CUADRO_PERFIL).archivo).toBe(
      'cuadros_tasas_indicadores_eph_12_26.xls',
    )
  })
})
