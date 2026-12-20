import { describe, expect, it } from 'vitest'
import { construirPreciosPromedio } from '@/finanzas/indices/ipc/precios-promedio/normalizacion/construirPreciosPromedio.js'
import { parsearLibroPreciosPromedio } from '@/finanzas/indices/ipc/precios-promedio/parseo/parsearPreciosPromedio.js'
import { libroPreciosPromedioFixture } from './fixtures/libro.js'

describe('precios promedio del IPC', () => {
  it('lee regiones, unidades, alias de GBA y celdas no publicadas', () => {
    const parseado = parsearLibroPreciosPromedio(
      libroPreciosPromedioFixture({ secretoPatagonia: true }),
    )
    const construido = construirPreciosPromedio(parseado, {
      actualizado: '2026-12-20',
    })

    expect(construido.resumen.regiones.map(item => item.id)).toEqual([
      'gba',
      'pampeana',
      'noreste',
      'noroeste',
      'cuyo',
      'patagonia',
    ])
    expect(construido.resumen.productos.map(item => item.id)).toEqual([
      'asado',
      'carne-picada-comun',
      'pan-frances',
      'yerba-mate',
    ])
    expect(
      construido.resumen.productos.find(item => item.id === 'pan-frances'),
    ).toMatchObject({
      nombre: 'Pan francés',
      unidad: 'kg',
      rubro: 'coicop-argentina-2019-01-1-1',
    })
    expect(
      construido.resumen.productos.find(item => item.id === 'asado').regiones,
    ).toEqual(['gba'])
    expect(construido.resumen.ultimo.periodo).toBe('2017-11')

    const panGbaAbril = construido.series.find(
      fila =>
        fila.periodo === '2016-04' &&
        fila.regionId === 'gba' &&
        fila.productoId === 'pan-frances',
    )
    expect(panGbaAbril.precio).toBe(29.85)

    const panGbaJunio = construido.series.find(
      fila =>
        fila.periodo === '2017-06' &&
        fila.regionId === 'gba' &&
        fila.productoId === 'pan-frances',
    )
    expect(panGbaJunio.precio).toBe(38.64)

    const picadaPatagonia = construido.series.find(
      fila =>
        fila.periodo === '2017-07' &&
        fila.regionId === 'patagonia' &&
        fila.productoId === 'carne-picada-comun',
    )
    expect(picadaPatagonia.precio).toBeNull()

    const asado = construido.series.filter(fila => fila.productoId === 'asado')
    expect(asado.every(fila => fila.regionId === 'gba')).toBe(true)
    expect(asado).toHaveLength(5)
  })

  it('falla si falta una región en la hoja regional', () => {
    expect(() =>
      parsearLibroPreciosPromedio(
        libroPreciosPromedioFixture({ omitirRegion: 'Cuyo' }),
      ),
    ).toThrow(/Missing region cuyo/)
  })
})
