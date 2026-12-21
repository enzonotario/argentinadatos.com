import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { construirIcc } from '@/finanzas/indices/icc/normalizacion/construirIcc.js'
import {
  idAperturaIcc,
  parentAperturaIcc,
} from '@/finanzas/indices/icc/catalogo.js'

const icc = JSON.parse(
  await readFile(new URL('./fixtures/icc.json', import.meta.url), 'utf8'),
)

describe('construcción de ICC', () => {
  it('arma nivel general, capítulos, ítems y metadatos', () => {
    const publicado = construirIcc(icc, { actualizado: '2026-12-21' })

    expect(publicado.meta).toMatchObject({
      actualizado: '2026-12-21',
      periodoBase: '2022-01',
      anioBase: 1993,
      ultimoMes: '2016-11',
    })
    expect(
      publicado.meta.catalogo.find(item => item.id === 'nivel-general'),
    ).toMatchObject({
      nivel: 'general',
      parentId: null,
    })
    expect(
      publicado.meta.catalogo.find(item => item.id === '01'),
    ).toMatchObject({
      nombre: 'Materiales',
      nivel: 'capitulo',
      parentId: 'nivel-general',
    })

    expect(publicado.series[0]).toMatchObject({
      fecha: '2015-11',
      aperturaId: 'nivel-general',
      valor: 11.8923,
      variacionMensual: 0.9,
      variacionInteranual: null,
    })

    const diciembre = publicado.series.find(
      item => item.fecha === '2015-12' && item.aperturaId === 'nivel-general',
    )
    expect(diciembre.variacionMensual).toBeCloseTo(
      (12.2254 / 11.8923 - 1) * 100,
    )

    const noviembre = publicado.series.find(
      item => item.fecha === '2016-11' && item.aperturaId === 'nivel-general',
    )
    expect(noviembre.variacionInteranual).toBeCloseTo((20 / 11.8923 - 1) * 100)

    const grupo = publicado.series.find(item => item.aperturaId === '02-01')
    expect(grupo).toMatchObject({
      nivel: 'grupo',
      parentId: '02',
      valor: null,
      variacionMensual: 1.7,
      variacionInteranual: 36.8,
    })

    const item = publicado.series.find(item => item.aperturaId === 'it-01')
    expect(item).toMatchObject({
      apertura: 'Movimiento de tierra',
      nivel: 'item',
      parentId: 'nivel-general',
      valor: 17.2,
    })
  })

  it('usa ids URL-safe y padres de capítulos', () => {
    expect(
      idAperturaIcc({ nivel: 'Nivel general', codigo_apertura: '0' }),
    ).toBe('nivel-general')
    expect(
      parentAperturaIcc({
        nivel: 'Producto',
        codigo_apertura: '01-15310-11',
      }),
    ).toBe('01')
    expect(
      parentAperturaIcc({ nivel: 'Grupo', codigo_apertura: '02-01' }),
    ).toBe('02')
  })
})
