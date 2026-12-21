import { describe, expect, it } from 'vitest'
import {
  parsearLibroEmaeGeneral,
  parsearLibroEmaeSectores,
} from '@/actividad/emae/parseo/parsearEmae.js'
import {
  libroEmaeGeneralFixture,
  libroEmaeSectoresFixture,
} from './fixtures/libros.js'

describe('parseo EMAE', () => {
  it('lee el nivel general desde la planilla mensual y deja en null la i.a. de 2004', () => {
    const series = parsearLibroEmaeGeneral(libroEmaeGeneralFixture())

    expect(series.map(item => item.fecha)).toEqual([
      '2004-01',
      '2004-02',
      '2025-09',
      '2026-08',
      '2026-09',
      '2026-10',
    ])
    expect(series[0]).toEqual({
      fecha: '2004-01',
      original: 92.62750602691052,
      variacionInteranual: null,
      desestacionalizada: 98.45646998899193,
      tendenciaCiclo: 96.02247088740788,
    })
    expect(series.at(-1)).toMatchObject({
      fecha: '2026-10',
      original: 150.01754084220485,
      variacionInteranual: -1.84247035630708,
      desestacionalizada: 152.1511612675318,
    })
    expect(
      series.find(item => item.fecha === '2026-09').variacionInteranual,
    ).toBe(-1.1014615048210108)
  })

  it('lee índices y variación interanual sectorial con ids A–O y T_S', () => {
    const parseado = parsearLibroEmaeSectores(libroEmaeSectoresFixture())

    expect(parseado.catalogo.map(item => item.id)).toEqual([
      'A',
      'B',
      'C',
      'D',
      'E',
      'F',
      'G',
      'H',
      'I',
      'J',
      'K',
      'L',
      'M',
      'N',
      'O',
      'T_S',
    ])
    expect(
      parseado.sectores.find(
        item => item.fecha === '2004-01' && item.sectorId === 'A',
      ),
    ).toMatchObject({
      sector: 'Agricultura, ganadería, caza y silvicultura',
      indice: 65.99535021807492,
      variacionInteranual: null,
    })
    expect(
      parseado.sectores.find(
        item => item.fecha === '2026-10' && item.sectorId === 'B',
      ),
    ).toMatchObject({
      sector: 'Pesca',
      indice: 57.91661942365274,
      variacionInteranual: -51.1007304082835,
    })
    expect(
      parseado.sectores.find(
        item => item.fecha === '2026-10' && item.sectorId === 'T_S',
      ),
    ).toMatchObject({
      sector: 'Impuestos netos de subsidios',
      indice: 182.17,
    })
  })
})
