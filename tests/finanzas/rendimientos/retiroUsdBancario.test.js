import { describe, expect, it } from 'vitest'
import {
  getRetiroUsdBancario,
  RETIRO_USD_BANCARIO_POR_ENTIDAD,
} from '@/finanzas/rendimientos/retiroUsdBancario.js'

describe('getRetiroUsdBancario', () => {
  it('marca false las billeteras crypto conocidas', () => {
    for (const entidad of Object.keys(RETIRO_USD_BANCARIO_POR_ENTIDAD)) {
      expect(getRetiroUsdBancario(entidad)).toBe(false)
    }
  })

  it('es case-insensitive y default false', () => {
    expect(getRetiroUsdBancario('LemonCash')).toBe(false)
    expect(getRetiroUsdBancario('desconocida')).toBe(false)
    expect(getRetiroUsdBancario('')).toBe(false)
  })
})
