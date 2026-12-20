import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { AREAS_EPH } from '@/eph/catalogo.js'
import { resolverArea } from '@/eph/normalizacion/areas.js'
import {
  aglomeradosSinMapeo,
  construirMercado,
  construirPobreza,
} from '@/eph/normalizacion/construirEph.js'
import { periodoMercado, periodoPobreza } from '@/eph/normalizacion/periodos.js'

const pobreza = JSON.parse(
  await readFile(new URL('./fixtures/pobreza.json', import.meta.url), 'utf8'),
)
const mercado = JSON.parse(
  await readFile(new URL('./fixtures/mercado.json', import.meta.url), 'utf8'),
)
const indiceGeo = JSON.parse(
  await readFile(
    new URL(
      '../../datos/v1/geo/departamentos/indice/index.json',
      import.meta.url,
    ),
    'utf8',
  ),
)

describe('períodos EPH', () => {
  it('formatea semestres y trimestres publicados', () => {
    expect(periodoPobreza({ anio: 2025, semestre: 1, periodo: '20251S' })).toBe(
      '2025-S1',
    )
    expect(
      periodoMercado({ anio: 2025, trimestre: 2, periodo: '20252T' }),
    ).toBe('2025-T2')
  })
})

describe('catálogo de aglomerados EPH', () => {
  it('mapea T_31_A al total y Gran Córdoba a Capital y partidos vecinos', () => {
    expect(resolverArea({ area_geografica_nom: 'T_31_A' }).id).toBe('00')
    const cordoba = resolverArea({
      area_geografica_nom: 'Gran Córdoba',
      area_geografica_cod: 13,
    })
    expect(cordoba.departamentos).toContain('14014')
    expect(cordoba.lat).toBeCloseTo(-31.415, 3)
  })

  it('usa comunas CABA 02007 a 02105 y ids del índice geo', () => {
    const idsGeo = new Set(indiceGeo.departamentos.map(item => item.id))
    const caba = AREAS_EPH.find(area => area.id === '32')
    expect(caba.departamentos).toEqual([
      '02007',
      '02014',
      '02021',
      '02028',
      '02035',
      '02042',
      '02049',
      '02056',
      '02063',
      '02070',
      '02077',
      '02084',
      '02091',
      '02098',
      '02105',
    ])

    for (const area of AREAS_EPH) {
      for (const id of area.departamentos) {
        expect(idsGeo.has(id), `${area.id} ${id}`).toBe(true)
      }
    }
  })
})

describe('construcción de series EPH', () => {
  it('arma pobreza con tasas en porcentaje y último período', () => {
    const publicado = construirPobreza(pobreza, { actualizado: '2026-12-20' })
    expect(publicado.resumen.actualizado).toBe('2026-12-20')
    expect(publicado.resumen.metodologia).toMatch(/API-INDEC/)
    expect(publicado.resumen.aglomerados.map(item => item.id)).toEqual([
      '00',
      '13',
    ])
    expect(publicado.resumen.aglomerados[0].ultimo).toEqual({
      periodo: '2025-S2',
      pobrezaPersonas: 28.2,
      pobrezaHogares: 21,
      indigenciaPersonas: 6.3,
      indigenciaHogares: 4.8,
    })
    expect(publicado.series).toContainEqual({
      aglomeradoId: '00',
      periodo: '2025-S1',
      anio: 2025,
      semestre: 1,
      pobrezaPersonas: 31.6,
      pobrezaHogares: 24.1,
      indigenciaPersonas: 6.9,
      indigenciaHogares: 5.6,
    })
    expect(aglomeradosSinMapeo(publicado.resumen.aglomerados)).toEqual([])
  })

  it('arma mercado de trabajo y conserva tasas nulas', () => {
    const publicado = construirMercado(mercado, { actualizado: '2026-12-20' })
    expect(publicado.resumen.metodologia).toMatch(/empleoInformal/)
    expect(publicado.resumen.aglomerados[0].ultimo).toEqual({
      periodo: '2026-T3',
      actividad: 48.6,
      empleo: 44.6,
      desocupacion: 8.3,
      empleoInformal: 19.7,
      subocupacion: 11.5,
    })
    const caba = publicado.series.find(item => item.aglomeradoId === '32')
    expect(caba.empleoFormal).toBeNull()
    expect(caba.empleoInformal).toBeNull()
    expect(
      publicado.resumen.aglomerados.find(item => item.id === '32')
        .departamentos[0],
    ).toBe('02007')
  })
})
