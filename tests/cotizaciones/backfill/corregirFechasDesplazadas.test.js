import { describe, expect, it } from 'vitest'
import {
  corregirHistoricoDesplazado,
  desplazarMapaPorFecha,
  restarUnDia,
} from '@/cotizaciones/backfill/corregirFechasDesplazadas.js'

describe('corregirFechasDesplazadas', () => {
  it('resta un día calendario', () => {
    expect(restarUnDia('2026-12-01')).toBe('2026-11-30')
    expect(restarUnDia('2026-09-13')).toBe('2026-09-12')
  })

  it('desplaza carpetas diarias: d recibe d+1 (caso Convertilo)', () => {
    const porFecha = new Map([
      ['2026-11-29', { casa: 'blue', venta: 1695, fecha: '2026-11-29' }],
      ['2026-11-30', { casa: 'blue', venta: 1695, fecha: '2026-11-30' }],
      ['2026-12-01', { casa: 'blue', venta: 1680, fecha: '2026-12-01' }],
      ['2026-12-02', { casa: 'blue', venta: 1670, fecha: '2026-12-02' }],
    ])

    const { corregido, eliminadas } = desplazarMapaPorFecha(
      porFecha,
      '2026-11-30',
    )

    expect(corregido.get('2026-11-30')).toEqual({
      casa: 'blue',
      venta: 1680,
      fecha: '2026-11-30',
    })
    expect(corregido.get('2026-12-01')).toEqual({
      casa: 'blue',
      venta: 1670,
      fecha: '2026-12-01',
    })
    expect(corregido.has('2026-12-02')).toBe(false)
    expect(eliminadas).toContain('2026-12-02')
  })

  it('conserva un hueco intermedio y solo elimina el final sin d+1', () => {
    const porFecha = new Map([
      ['2026-10-16', { venta: 1, fecha: '2026-10-16' }],
      ['2026-10-17', { venta: 2, fecha: '2026-10-17' }],
      // falta 2026-10-18
      ['2026-10-19', { venta: 3, fecha: '2026-10-19' }],
      ['2026-10-20', { venta: 4, fecha: '2026-10-20' }],
    ])

    const { corregido, eliminadas } = desplazarMapaPorFecha(
      porFecha,
      '2026-10-16',
    )

    expect(corregido.get('2026-10-16')).toEqual({
      venta: 2,
      fecha: '2026-10-16',
    })
    expect(corregido.get('2026-10-17')).toEqual({
      venta: 2,
      fecha: '2026-10-17',
    })
    expect(corregido.get('2026-10-19')).toEqual({
      venta: 4,
      fecha: '2026-10-19',
    })
    expect(eliminadas).toEqual(['2026-10-20'])
  })

  it('corrige el histórico en memoria sin tocar fechas previas', () => {
    const items = [
      { casa: 'blue', venta: 1540, fecha: '2026-09-12' },
      { casa: 'blue', venta: 1545, fecha: '2026-09-13' },
      { casa: 'blue', venta: 1555, fecha: '2026-09-14' },
      { casa: 'blue', venta: 1560, fecha: '2026-09-15' },
    ]

    const corregido = corregirHistoricoDesplazado(
      items,
      item => `${item.casa}|${item.fecha}`,
      '2026-09-13',
    )

    expect(corregido).toEqual([
      { casa: 'blue', venta: 1545, fecha: '2026-09-12' },
      { casa: 'blue', venta: 1555, fecha: '2026-09-13' },
      { casa: 'blue', venta: 1560, fecha: '2026-09-14' },
    ])
  })
})
