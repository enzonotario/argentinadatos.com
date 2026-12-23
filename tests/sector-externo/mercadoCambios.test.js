import { describe, expect, it } from 'vitest'
import {
  esMesPublicadoSectores,
  periodosAConsultar,
  validarArbolMensual,
  validarSectores,
} from '@/sector-externo/mercado-cambios/extraccion/extraerMercadoCambios.js'
import {
  aplanarRubros,
  filaSectorDesdeRaices,
  signoDeConcepto,
  totalesDesdePayload,
} from '@/sector-externo/mercado-cambios/normalizacion/construirMercadoCambios.js'

const mercado = {
  periodo: '202609',
  rubros: [
    {
      codigo: 5000,
      descripción: 'RESULTADO MERCADO DE CAMBIOS',
      monto: 218.3467,
      hijos: [
        {
          codigo: 1000,
          descripción: 'Cuenta Corriente',
          monto: 1718.675,
          hijos: [
            {
              codigo: 1002,
              descripción: 'Cobros de exportaciones de bienes',
              monto: 9534.169,
              hijos: [
                {
                  codigo: 1,
                  descripción: 'Cobros de exportaciones',
                  monto: 5981.6641,
                  hijos: [],
                },
              ],
            },
            {
              codigo: 1003,
              descripción: 'Pagos de importaciones de bienes',
              monto: -6216.8062,
              hijos: [
                {
                  codigo: 6,
                  descripción: 'Pagos anticipados de importaciones',
                  monto: -389.5642,
                  hijos: [],
                },
              ],
            },
          ],
        },
        {
          codigo: 3010,
          descripción:
            'Operaciones de canje por transferencias con el exterior',
          monto: -84.6626,
          hijos: [],
        },
      ],
    },
    {
      codigo: 6000,
      descripción:
        'Pago del saldo en moneda extranjera por uso de tarjetas en el exterior',
      monto: 190.2354,
      hijos: [],
    },
  ],
}

const sectoresPayload = [
  {
    periodo: '202609',
    Sectores: [
      {
        sector: 20,
        codigo: 70,
        descripción: 'Concepto no informado por el cliente',
        monto: 0,
        hijos: [],
      },
      {
        sector: 20,
        codigo: 1000,
        descripción: 'Cuenta Corriente',
        monto: 3_292_417_271.6057,
        hijos: [
          {
            sector: 20,
            codigo: 1002,
            descripción: 'Cobros de exportaciones de bienes',
            monto: 3_400_000_000,
            hijos: [],
          },
          {
            sector: 20,
            codigo: 1003,
            descripción: 'Pagos de importaciones de bienes',
            monto: -107_582_728.3943,
            hijos: [],
          },
        ],
      },
      {
        sector: 20,
        codigo: 2000,
        descripción: 'Cuenta Capital',
        monto: 0,
        hijos: [],
      },
      {
        sector: 20,
        codigo: 3000,
        descripción: 'Cuenta Financiera',
        monto: 19_598_684.9644,
        hijos: [
          {
            sector: 20,
            codigo: 3001,
            descripción: 'Inversión directa y de portafolio de no residentes',
            monto: 19_598_684.9644,
            hijos: [],
          },
        ],
      },
    ],
  },
]

describe('mercado de cambios', () => {
  it('valida el arbol mensual de mercado', () => {
    expect(() =>
      validarArbolMensual(mercado, '202609', 'mercado de cambios'),
    ).not.toThrow()
    expect(() =>
      validarArbolMensual(
        { periodo: '202609', rubros: 'x' },
        '202609',
        'mercado',
      ),
    ).toThrow(/Schema inválido/)
  })

  it('deriva ingresos y egresos desde las hojas del resultado', () => {
    const totales = totalesDesdePayload(mercado)
    expect(totales.ingresos).toBe(5981.6641)
    expect(totales.egresos).toBe(474.2268)
    expect(totales.neto).toBe(5507.4373)
    expect(totales.resultado).toBe(218.3467)
  })

  it('excluye el memorandum 6000 de los totales', () => {
    const flat = aplanarRubros(mercado)
    expect(flat.some(f => f.codigo === 6000 && f.hoja)).toBe(true)
    const sinMemo = totalesDesdePayload(mercado)
    const conMemoComoHoja = 5981.6641 + 190.2354
    expect(sinMemo.ingresos).not.toBe(conMemoComoHoja)
  })

  it('asigna signo de flujo segun el nodo de ingreso o egreso', () => {
    const flat = aplanarRubros(mercado)
    const indice = new Map(flat.map(f => [f.codigo, f]))
    expect(signoDeConcepto(indice.get(1), indice)).toBe('ingreso')
    expect(signoDeConcepto(indice.get(6), indice)).toBe('egreso')
    expect(signoDeConcepto(indice.get(3010), indice)).toBe('neto')
    expect(signoDeConcepto(indice.get(5000), indice)).toBe('resultado')
    expect(signoDeConcepto(indice.get(6000), indice)).toBe('memorandum')
  })

  it('detecta sectores no publicados', () => {
    expect(esMesPublicadoSectores(sectoresPayload)).toBe(true)
    expect(esMesPublicadoSectores([])).toBe(false)
    expect(
      esMesPublicadoSectores([
        {
          periodo: '202611',
          Sectores: [
            {
              sector: 0,
              codigo: 1000,
              descripción: 'Cuenta Corriente',
              monto: 0,
              hijos: [],
            },
          ],
        },
      ]),
    ).toBe(false)
  })

  it('valida schema de sectores', () => {
    expect(() => validarSectores(sectoresPayload, '202609')).not.toThrow()
    expect(() => validarSectores({ periodo: '202609' }, '202609')).toThrow(
      /Schema inválido/,
    )
  })

  it('convierte montos de sector de USD a millones', () => {
    const fila = filaSectorDesdeRaices(sectoresPayload[0].Sectores)
    expect(fila.sector).toBe(20)
    expect(fila.sectorNombre).toBe('Oleaginosos y Cerealeros')
    expect(fila.cuentaCorriente).toBe(3292.417272)
    expect(fila.cuentaFinanciera).toBe(19.598685)
    expect(fila.neto).toBe(3312.015957)
    expect(fila.ingresos).toBe(3419.598685)
    expect(fila.egresos).toBe(107.582728)
  })

  it('elige backfill completo sin datos previos', () => {
    const periodos = periodosAConsultar({
      fechasExistentes: [],
      ahora: new Date('2026-09-15T00:00:00Z'),
    })
    expect(periodos[0]).toBe('200301')
    expect(periodos.at(-1)).toBe('202609')
  })
})
