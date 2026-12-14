import { describe, expect, it } from 'vitest'
import {
  getProveedorMcp,
  PROVEEDORES_MCP,
} from '@/finanzas/mcp/proveedoresMcp.js'

describe('PROVEEDORES_MCP', () => {
  it('lista proveedores con slug único, estado válido y fuente', () => {
    const slugs = PROVEEDORES_MCP.map(p => p.entidad)
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const proveedor of PROVEEDORES_MCP) {
      expect(proveedor.entidad).toMatch(/^[a-z0-9-]+$/)
      expect(proveedor.mcp).toBe(true)
      expect(['produccion', 'beta']).toContain(proveedor.estado)
      expect(proveedor.fuente).toMatch(/^https:\/\//)
      expect(proveedor.fechaFuente).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      if ('acceso' in proveedor) {
        expect(proveedor.estado).toBe('beta')
        expect(['abierto', 'cerrado']).toContain(proveedor.acceso)
      }
      if ('nota' in proveedor) {
        expect(typeof proveedor.nota).toBe('string')
        expect(proveedor.nota.length).toBeGreaterThan(0)
      }
    }
  })

  it('separa producción de beta', () => {
    const porEstado = estado =>
      PROVEEDORES_MCP.filter(p => p.estado === estado).map(p => p.entidad)
    expect(porEstado('produccion')).toEqual([
      'ripio',
      'wallbit',
      'iol',
      'cresium',
      'uala',
      'mercado-pago',
      'talo',
      'global66',
      'wise',
      'payoneer',
    ])
    expect(porEstado('beta')).toEqual(['nuez', 'belo'])
  })

  it('incluye nota opcional solo en Mercado Pago', () => {
    expect(getProveedorMcp('mercado-pago')?.nota).toBe(
      'MCP para desarrolladores/integradores; no opera la billetera del usuario',
    )
    expect(getProveedorMcp('talo')?.nota).toBeUndefined()
  })

  it('marca acceso solo en betas: Nuez abierta y Belo cerrada', () => {
    expect(getProveedorMcp('nuez')?.acceso).toBe('abierto')
    expect(getProveedorMcp('belo')?.acceso).toBe('cerrado')
    expect(getProveedorMcp('uala')?.acceso).toBeUndefined()
    expect(getProveedorMcp('ripio')?.acceso).toBeUndefined()
  })
})

describe('getProveedorMcp', () => {
  it('es case-insensitive y devuelve null si no está listado', () => {
    expect(getProveedorMcp('IOL')?.estado).toBe('produccion')
    expect(getProveedorMcp('uala')?.estado).toBe('produccion')
    expect(getProveedorMcp('nuez')?.estado).toBe('beta')
    expect(getProveedorMcp('nuez')?.nombre).toBe('Nuez App')
    expect(getProveedorMcp('galicia')).toBeNull()
    expect(getProveedorMcp('')).toBeNull()
  })
})
