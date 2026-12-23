import { describe, expect, it } from 'vitest'
import {
  esMesPublicado,
  fechaDesdePeriodo,
  periodosAConsultar,
  validarBalance,
} from '@/sector-externo/balance-cambiario/extraccion/extraerBalanceCambiario.js'
import {
  aplanarRubros,
  filaAnchaDesdeConceptos,
  filaAnchaDesdePayload,
} from '@/sector-externo/balance-cambiario/normalizacion/construirBalanceCambiario.js'

const muestra = {
  periodo: '202609',
  rubros: [
    {
      codigo: 1013,
      descripción: 'Cuenta Corriente cambiaria',
      monto: 1520.8749,
      hijos: [
        {
          codigo: 1014,
          descripción: 'Bienes',
          monto: 3317.3628,
          hijos: [
            {
              codigo: 1015,
              descripción: 'Cobros por exportaciones de bienes',
              monto: 9534.169,
              hijos: [],
            },
            {
              codigo: 1016,
              descripción: 'Pagos por importaciones de bienes',
              monto: 6216.8062,
              hijos: [],
            },
          ],
        },
      ],
    },
    {
      codigo: 3030,
      descripción: 'Compra-venta',
      monto: -2537.5031,
      hijos: [],
    },
    {
      codigo: 4002,
      descripción: 'Variación de Reservas',
      monto: -1641.5617,
      hijos: [],
    },
  ],
}

describe('balance cambiario', () => {
  it('convierte periodo a primer día del mes', () => {
    expect(fechaDesdePeriodo('202609')).toBe('2026-09-01')
  })

  it('detecta meses no publicados (montos en cero)', () => {
    expect(esMesPublicado(muestra)).toBe(true)
    expect(
      esMesPublicado({
        periodo: '202610',
        rubros: [
          {
            codigo: 1013,
            descripción: 'Cuenta Corriente cambiaria',
            monto: 0,
            hijos: [
              {
                codigo: 1014,
                descripción: 'Bienes',
                monto: 0,
                hijos: [],
              },
            ],
          },
        ],
      }),
    ).toBe(false)
  })

  it('valida schema y falla ante claves faltantes', () => {
    expect(() => validarBalance(muestra, '202609')).not.toThrow()
    expect(() =>
      validarBalance({ periodo: '202609', rubros: 'x' }, '202609'),
    ).toThrow(/Schema inválido/)
  })

  it('mapea agregados por codigo', () => {
    const fila = filaAnchaDesdePayload(muestra)
    expect(fila.cuentaCorriente).toBe(1520.8749)
    expect(fila.bienes).toBe(3317.3628)
    expect(fila.compraVentaBilletesPrivado).toBe(-2537.5031)
    expect(fila.variacionReservas).toBe(-1641.5617)
    expect(fila.cobrosExportacionesBienes).toBe(9534.169)
    expect(fila.pagosImportacionesBienes).toBe(6216.8062)
  })

  it('reconstruye campos anchos desde conceptos ya aplanados', () => {
    const fila = filaAnchaDesdeConceptos([
      { codigo: 4002, valor: -1641.5617 },
      { codigo: 3024, valor: -794.2 },
      { codigo: 1015, valor: 9534.169 },
    ])
    expect(fila.variacionReservas).toBe(-1641.5617)
    expect(fila.fmi).toBe(-794.2)
    expect(fila.cobrosExportacionesBienes).toBe(9534.169)
  })

  it('aplana el arbol con padre y nivel', () => {
    const flat = aplanarRubros(muestra)
    expect(flat[0]).toMatchObject({
      codigo: 1013,
      codigoPadre: null,
      nivel: 0,
      valor: 1520.8749,
    })
    expect(flat[1]).toMatchObject({
      codigo: 1014,
      codigoPadre: 1013,
      nivel: 1,
    })
  })

  it('elige backfill completo sin datos previos', () => {
    const periodos = periodosAConsultar({
      fechasExistentes: [],
      ahora: new Date('2026-09-15T00:00:00Z'),
    })
    expect(periodos[0]).toBe('200301')
    expect(periodos.at(-1)).toBe('202609')
    expect(periodos.length).toBeGreaterThan(200)
  })

  it('en incremental solo pide faltantes y ultimos 6 meses', () => {
    const existentes = []
    for (let anio = 2003; anio <= 2026; anio++) {
      const hastaMes = anio === 2026 ? 3 : 12
      for (let mes = 1; mes <= hastaMes; mes++) {
        existentes.push(`${anio}-${String(mes).padStart(2, '0')}-01`)
      }
    }
    const periodos = periodosAConsultar({
      fechasExistentes: existentes,
      ahora: new Date('2026-09-15T00:00:00Z'),
    })
    expect(periodos).toEqual([
      '202604',
      '202605',
      '202606',
      '202607',
      '202608',
      '202609',
    ])
  })
})
