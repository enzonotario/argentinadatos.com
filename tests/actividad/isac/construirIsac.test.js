import { describe, expect, it } from 'vitest'
import { construirIsac } from '@/actividad/isac/normalizacion/construirIsac.js'
import { parsearLibroIsac } from '@/actividad/isac/parseo/parsearIsac.js'
import { libroIsacFixture } from './fixtures/libros.js'

describe('construcción de ISAC', () => {
  it('arma series, insumos y metadatos', () => {
    const publicado = construirIsac(parsearLibroIsac(libroIsacFixture()), {
      actualizado: '2026-12-21',
    })

    expect(publicado.meta).toMatchObject({
      actualizado: '2026-12-21',
      anioBase: 2004,
      ultimoMes: '2026-10',
    })
    expect(publicado.meta.insumos.map(item => item.id)).toEqual([
      'cemento-portland',
      'hormigon-elaborado',
      'resto',
    ])
    expect(publicado.series[0].fecha).toBe('2012-01')
    expect(publicado.series.at(-1)).toMatchObject({
      fecha: '2026-10',
      original: 163.09007253459052,
      desestacionalizado: 146.369036253404,
    })
    expect(
      publicado.insumos.find(
        item => item.fecha === '2026-10' && item.insumoId === 'resto',
      ),
    ).toMatchObject({
      insumoId: 'resto',
      variacionInteranual: 19.03961238485108,
    })
    expect(publicado.meta.metodologia).toMatch(/secreto estadístico/)
  })
})
