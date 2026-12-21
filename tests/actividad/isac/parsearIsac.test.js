import { describe, expect, it } from 'vitest'
import { parsearLibroIsac } from '@/actividad/isac/parseo/parsearIsac.js'
import { libroIsacFixture } from './fixtures/libros.js'

describe('parseo ISAC', () => {
  it('lee nivel general e insumos desde los cuadros del libro', () => {
    const parseado = parsearLibroIsac(libroIsacFixture())

    expect(parseado.general.map(item => item.fecha)).toEqual([
      '2012-01',
      '2012-02',
      '2013-01',
      '2026-10',
    ])
    expect(parseado.general[0]).toMatchObject({
      fecha: '2012-01',
      original: 169.9,
      desestacionalizado: 181.96,
      tendenciaCiclo: 175.17,
      variacionInteranual: null,
      variacionMensual: null,
    })
    expect(parseado.general.at(-1)).toMatchObject({
      fecha: '2026-10',
      original: 163.09007253459052,
      variacionInteranual: -3.1501451970526233,
      variacionMensual: -4.329793408413563,
    })

    expect(parseado.catalogo.map(item => item.id)).toEqual([
      'cemento-portland',
      'hormigon-elaborado',
      'resto',
    ])
    const cemento = parseado.insumos.find(
      item => item.fecha === '2026-10' && item.insumoId === 'cemento-portland',
    )
    expect(cemento).toMatchObject({
      insumo: 'Cemento portland',
      indice: 173.74270163285502,
      variacionInteranual: -9.349402915408545,
    })
    const resto2012 = parseado.insumos.find(
      item => item.fecha === '2012-01' && item.insumoId === 'resto',
    )
    expect(resto2012.variacionInteranual).toBeNull()
  })
})
