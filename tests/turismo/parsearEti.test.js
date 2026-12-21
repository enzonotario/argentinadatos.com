import { describe, expect, it } from 'vitest'
import { parsearSaldoEti } from '@/turismo/parseo/parsearEti.js'
import { libroSaldoEtiFixture } from './fixtures/libros.js'

describe('parseo ETI', () => {
  it('lee la serie nacional de receptivo, emisivo y saldo', () => {
    const filas = parsearSaldoEti(libroSaldoEtiFixture())
    const octubre = filas.filter(fila => fila.fecha === '2026-10')
    expect(octubre).toHaveLength(2)
    expect(octubre.find(fila => fila.tipo === 'receptivo').turistas).toBe(
      443378,
    )
    expect(octubre.find(fila => fila.tipo === 'emisivo').saldo).toBe(-198273)
  })
})
