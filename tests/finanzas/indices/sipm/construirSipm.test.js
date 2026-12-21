import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import {
  aperturasRecientes,
  construirSipm,
} from '@/finanzas/indices/sipm/normalizacion/construirSipm.js'
import {
  idAperturaSipm,
  parentAperturaSipm,
} from '@/finanzas/indices/sipm/catalogo.js'

const sipm = JSON.parse(
  await readFile(new URL('./fixtures/sipm.json', import.meta.url), 'utf8'),
)

describe('construcción de SIPM', () => {
  it('arma nivel general, aperturas jerárquicas y metadatos', () => {
    const publicado = construirSipm(sipm, { actualizado: '2026-12-21' })

    expect(publicado.meta).toMatchObject({
      actualizado: '2026-12-21',
      periodoBase: '2015-12',
      anioBase: 1993,
      ultimoMes: '2016-12',
    })
    expect(publicado.meta.indices.map(item => item.id)).toEqual([
      'ipim',
      'ipib',
      'ipp',
    ])
    expect(
      publicado.meta.catalogo.find(item => item.id === 'clase-0111'),
    ).toMatchObject({
      nivel: 'clase',
      parentId: 'grupo-011',
    })
    expect(
      publicado.meta.catalogo.find(item => item.id === 'clase-2101'),
    ).toMatchObject({
      parentId: 'division-21',
    })

    expect(publicado.general[0]).toMatchObject({
      fecha: '2015-12',
      indice: 'ipim',
      valor: 100,
      variacionMensual: null,
      variacionInteranual: null,
    })
    expect(
      publicado.general.find(
        item => item.fecha === '2016-01' && item.indice === 'ipim',
      ),
    ).toMatchObject({
      valor: 102,
      variacionMensual: 2,
    })
    expect(
      publicado.general.find(
        item => item.fecha === '2016-12' && item.indice === 'ipim',
      ).variacionInteranual,
    ).toBeCloseTo(10)

    const nacionales = publicado.aperturas.find(
      item => item.aperturaId === 'origen-n',
    )
    expect(nacionales).toMatchObject({
      fecha: '2016-01',
      indice: 'ipim',
      apertura: 'Productos nacionales',
      nivel: 'origen',
      parentId: 'nivel-general',
      valor: 103,
      variacionMensual: 1.8,
    })
    expect(publicado.recientes).toEqual(publicado.aperturas)
    expect(publicado.porApertura.get('origen-n')).toEqual([
      {
        fecha: '2016-01',
        indice: 'ipim',
        valor: 103,
        variacionMensual: 1.8,
        variacionInteranual: null,
      },
    ])
    expect(
      publicado.meta.catalogo.every(item => /^[a-z0-9-]+$/.test(item.id)),
    ).toBe(true)
  })

  it('recorta las aperturas a los últimos 25 meses', () => {
    const filas = []
    for (let i = 0; i < 30; i += 1) {
      const mes = String((i % 12) + 1).padStart(2, '0')
      const anio = 2016 + Math.floor(i / 12)
      filas.push({
        fecha: `${anio}-${mes}`,
        indice: 'ipim',
        aperturaId: 'origen-n',
        apertura: 'Productos nacionales',
        nivel: 'origen',
        parentId: 'nivel-general',
        valor: 100 + i,
        variacionMensual: 1,
        variacionInteranual: 2,
      })
    }
    const recientes = aperturasRecientes(filas)
    expect([...new Set(recientes.map(fila => fila.fecha))]).toHaveLength(25)
    expect(recientes[0].fecha).toBe('2016-06')
    expect(recientes.at(-1).fecha).toBe('2018-06')
  })

  it('arma ids URL-safe y padres de la jerarquía SIPM', () => {
    expect(idAperturaSipm('Nivel general', 'NG')).toBe('nivel-general')
    expect(idAperturaSipm('Origen', 'N')).toBe('origen-n')
    expect(parentAperturaSipm('Sector', '3')).toBe('origen-i')
    expect(parentAperturaSipm('División', '14')).toBe('categoria-c')
    expect(parentAperturaSipm('Grupo', '151')).toBe('division-15')
    expect(parentAperturaSipm('Clase', '0111', new Set(['011']))).toBe(
      'grupo-011',
    )
  })
})
