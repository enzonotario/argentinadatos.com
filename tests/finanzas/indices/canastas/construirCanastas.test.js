import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import {
  HOGARES_REFERENCIA,
  UNIDADES_CONSUMIDORAS,
} from '@/finanzas/indices/canastas/catalogo.js'
import {
  construirCanastas,
  construirCrianza,
  fechaMensual,
} from '@/finanzas/indices/canastas/normalizacion/construirCanastas.js'

const canastas = JSON.parse(
  await readFile(new URL('./fixtures/canastas.json', import.meta.url), 'utf8'),
)
const crianza = JSON.parse(
  await readFile(new URL('./fixtures/crianza.json', import.meta.url), 'utf8'),
)

describe('normalización de canastas INDEC', () => {
  it('arma la serie mensual por adulto equivalente e ignora variaciones', () => {
    expect(fechaMensual({ periodo: '201604' })).toBe('2016-04-01')
    const construido = construirCanastas(canastas, {
      actualizado: '2026-12-20',
    })

    expect(construido.series).toHaveLength(3)
    expect(construido.series[0]).toEqual({
      fecha: '2016-04-01',
      region: 'gba',
      cba: 1514.53,
      cbt: 3663.66,
      inversaCoeficienteEngel: 2.42,
    })
    expect(construido.series.at(-1)).toEqual({
      fecha: '2026-11-01',
      region: 'gba',
      cba: 245193.09,
      cbt: 549232.52,
      inversaCoeficienteEngel: 2.24,
    })
    expect(construido.meta.regiones).toEqual([
      { id: 'gba', nombre: 'Gran Buenos Aires' },
    ])
    expect(construido.meta.unidadesConsumidoras).toEqual(UNIDADES_CONSUMIDORAS)
    expect(construido.meta.hogares.map(hogar => hogar.id)).toEqual([
      'hogar-1',
      'hogar-2',
      'hogar-3',
    ])
    expect(construido.meta.ultimo).toEqual({ fecha: '2026-11-01' })
  })

  it('publica los hogares de referencia con los valores oficiales de INDEC', () => {
    const construido = construirCanastas(canastas)
    const ultimo = construido.hogares.filter(
      fila => fila.fecha === '2026-11-01',
    )
    expect(ultimo).toEqual([
      {
        fecha: '2026-11-01',
        region: 'gba',
        hogar: 'hogar-1',
        adultosEquivalentes: 2.46,
        cba: 603175,
        cbt: 1351112,
      },
      {
        fecha: '2026-11-01',
        region: 'gba',
        hogar: 'hogar-2',
        adultosEquivalentes: 3.09,
        cba: 757646.65,
        cbt: 1697128.49,
      },
      {
        fecha: '2026-11-01',
        region: 'gba',
        hogar: 'hogar-3',
        adultosEquivalentes: 3.25,
        cba: 796877.54,
        cbt: 1785005.69,
      },
    ])

    const adulto = construido.series.at(-1)
    for (const hogar of HOGARES_REFERENCIA) {
      const fila = ultimo.find(item => item.hogar === hogar.id)
      expect(
        Math.abs(fila.cba - adulto.cba * hogar.adultosEquivalentes),
      ).toBeLessThan(0.02)
      expect(
        Math.abs(fila.cbt - adulto.cbt * hogar.adultosEquivalentes),
      ).toBeLessThan(0.02)
    }
  })

  it('deriva hogares si INDEC no publica esa fila', () => {
    const sinHogares = canastas.filter(fila => fila.nivel !== 'Hogar')
    const construido = construirCanastas(sinHogares)
    const hogar2 = construido.hogares.find(
      fila => fila.fecha === '2026-11-01' && fila.hogar === 'hogar-2',
    )
    expect(hogar2.cba).toBe(757646.65)
    expect(hogar2.cbt).toBe(1697128.49)
  })

  it('abre la canasta de crianza por tramo con bienes, cuidado y total', () => {
    const construido = construirCrianza(crianza)
    expect(construido.series).toHaveLength(12)
    expect(construido.series[0]).toEqual({
      fecha: '2020-01-01',
      tramo: 'menor-1',
      bienesServicios: 4572.99,
      cuidado: 13390.41,
      total: 17963.41,
    })
    expect(
      construido.series.filter(fila => fila.fecha === '2026-11-01'),
    ).toEqual([
      {
        fecha: '2026-11-01',
        tramo: 'menor-1',
        bienesServicios: 192231,
        cuidado: 409999,
        total: 602230,
      },
      {
        fecha: '2026-11-01',
        tramo: '1-3',
        bienesServicios: 248216,
        cuidado: 468570,
        total: 716786,
      },
      {
        fecha: '2026-11-01',
        tramo: '4-5',
        bienesServicios: 316132,
        cuidado: 292856,
        total: 608989,
      },
      {
        fecha: '2026-11-01',
        tramo: '6-12',
        bienesServicios: 392164,
        cuidado: 373557,
        total: 765721,
      },
    ])
  })
})
