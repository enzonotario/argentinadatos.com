import { describe, it, expect } from 'vitest'
import { extraerRebaCuentaRemunerada } from '@/finanzas/fci/otros/extraccion/extraerReba.js'
import { calcularTeaDesdeTna } from '@/finanzas/compartido/utils/tasas.js'

describe('extraerRebaCuentaRemunerada', () => {
  it('devuelve la TNA hardcodeada de la cuenta remunerada de Reba', async () => {
    const resultado = await extraerRebaCuentaRemunerada()

    expect(resultado.fondo).toBe('REBA')
    expect(resultado.tna).toBe(0.21)
    expect(resultado.tea).toBe(calcularTeaDesdeTna(0.21))
    expect(resultado.tope).toBe(1000000)
    expect(resultado.condiciones).toBe(
      'Remunera saldos entre $30.000 y $1.000.000.',
    )
    expect(resultado.condicionesCorto).toBe('Entre $30.000 y $1.000.000')
    expect(resultado.fecha).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})
