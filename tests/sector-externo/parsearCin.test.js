import { describe, expect, it } from 'vitest'
import { construirSectorExterno } from '@/sector-externo/normalizacion/construirSectorExterno.js'
import { parsearLibroCin } from '@/sector-externo/parseo/parsearCin.js'
import { libroCinFixture } from './fixtures/libros.js'

describe('parseo CIN', () => {
  it('lee balanza, servicios, deuda y PII desde el anexo trimestral', () => {
    const parseado = parsearLibroCin(libroCinFixture())
    const q2 = parseado.balanzaPagos.find(fila => fila.fecha === '2026-Q2')
    expect(q2.cuentaCorriente).toBeCloseTo(2213.981)
    expect(q2.bienes).toBeCloseTo(9293.031)
    expect(q2.servicios).toBeCloseTo(-2102.304)
    expect(q2.provisorio).toBe(true)
    expect(
      parseado.balanzaPagos.some(fila => fila.fecha.includes('TOTAL')),
    ).toBe(false)

    const viajes = parseado.servicios.find(
      fila => fila.fecha === '2026-Q2' && fila.servicioId === 'viajes',
    )
    expect(viajes.saldo).toBeCloseTo(-1229.306)
    expect(viajes.credito).toBe(180)
    expect(viajes.debito).toBeCloseTo(1409.306)
    expect(
      parseado.servicios.filter(fila => fila.fecha === '2026-Q2').length,
    ).toBeGreaterThanOrEqual(3)

    const deuda = parseado.deudaExterna.filter(fila => fila.fecha === '2026-Q2')
    expect(deuda.find(fila => fila.sectorId === 'total').monto).toBeCloseTo(
      327855.333,
    )
    expect(
      deuda.find(fila => fila.sectorId === 'gobierno-general').monto,
    ).toBeCloseTo(181113.291)

    const pii2015 = parseado.posicionInversion.find(
      fila => fila.fecha === '2015-Q4',
    )
    expect(pii2015.neta).toBe(40000)
    const pii = parseado.posicionInversion.find(
      fila => fila.fecha === '2026-Q2',
    )
    expect(pii.activos - pii.pasivos).toBeCloseTo(pii.neta)
  })

  it('arma series publicables en millones de dólares', () => {
    const construido = construirSectorExterno(
      parsearLibroCin(libroCinFixture()),
      {
        actualizado: '2026-12-21',
        urls: { cin: 'https://example.test/cin.xls' },
      },
    )
    expect(construido.meta.unidad).toContain('millones')
    expect(construido.meta.ultimoTrimestre.balanzaPagos).toBe('2026-Q2')
    expect(construido.balanzaPagos.at(-1).cuentaCorriente).toBe(2213.981)
    expect(
      construido.deudaExterna.filter(fila => fila.fecha === '2026-Q2').length,
    ).toBe(6)
  })
})
