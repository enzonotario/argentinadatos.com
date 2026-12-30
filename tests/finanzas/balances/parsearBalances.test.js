import { describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx'
import {
  factorUnidad,
  normalizarMonto,
  parsearNumero,
  tipoCuenta,
} from '@/finanzas/balances/cnv/montos.js'
import {
  parsearDescripcion,
  parsearListado,
} from '@/finanzas/balances/cnv/parsearListado.js'
import {
  extraerXml,
  parsearPresentacion,
} from '@/finanzas/balances/cnv/parsearPresentacion.js'
import { parsearRegimenes } from '@/finanzas/balances/cnv/clienteCnv.js'
import { CUENTAS, FICHA_PYME, ficha, listado } from './ayudas.js'

describe('montos de la CNV', () => {
  it.each([
    [' 5026.00', false, 5026],
    [' -', false, 0],
    ['', false, null],
    ['-15298517', false, -15298517],
    ['0.290417686754059', false, 0.290417686754059],
    ['1.502.34600', true, 1502346],
    ['-9.996.24750', true, -9996247.5],
    ['891.87100', true, 891871],
    ['6.490.536.076', false, 6490536076],
    ['1.234,50', false, 1234.5],
    ['1.23', true, 1.23],
    ['(9.999,25)', false, -9999.25],
    ['(823.914.257)', false, -823914257],
    ['13328708.', false, 13328708],
    ['558588"', false, 558588],
    ['-   ,', false, 0],
    ['1,234,567.50', false, 1234567.5],
    ['2,50093E+11', false, 250093000000],
    ['#REF!', false, null],
    ['N/A', false, null],
  ])('interpreta %j', (texto, puntosDeMiles, esperado) => {
    expect(parsearNumero(texto, puntosDeMiles)).toBe(esperado)
  })

  it('convierte unidades y nunca adivina las desconocidas', () => {
    expect(factorUnidad('MILES DE $')).toBe(1000)
    expect(factorUnidad('Millones de $')).toBe(1000000)
    expect(factorUnidad('$')).toBe(1)
    expect(factorUnidad('Miles de USD')).toBeNull()
    expect(normalizarMonto(5, null)).toBeNull()
  })

  it('distingue importes de índices', () => {
    expect(
      ['1999999', '8000000', '8000003', '8000005', '8000019', '8000027'].map(
        tipoCuenta,
      ),
    ).toEqual(['monto', 'por_accion', 'monto', 'monto', 'indice', 'indice'])
  })
})

describe('listado de presentaciones', () => {
  it('extrae identificador, ficha y fecha de publicación', () => {
    expect(
      parsearListado(listado({ id: 3596746 }, { id: 2, fecha: '3 sep. 2020' })),
    ).toEqual([
      {
        id: 3596746,
        guid: 'guid-3596746',
        fechaPublicacion: '2026-11-26T18:46:00-03:00',
        formulario: 'niif',
        norma: 'NIIF',
        tipo: 'consolidado',
        periodicidad: 'trimestral',
        fechaCierre: '2026-09-30',
      },
      expect.objectContaining({
        id: 2,
        fechaPublicacion: '2020-09-03T18:46:00-03:00',
      }),
    ])
  })

  it('rechaza una página que no es de una empresa', () => {
    expect(parsearListado(listado())).toEqual([])
    expect(() => parsearListado('<html>En mantenimiento</html>')).toThrow(
      'formato esperado',
    )
  })

  it('acepta las variantes de descripción', () => {
    expect(
      parsearDescripcion(
        'NORMA CONTABLE: NCP - TIPO BALANCE:INDIVIDUAL - PERIODICIDAD:ANUAL - FECHA CIERRE:30/06/22 - ESTADOS CONTABLES - COMERCIALES',
      ),
    ).toEqual({
      formulario: 'comerciales',
      norma: 'NCP',
      tipo: 'individual',
      periodicidad: 'anual',
      fechaCierre: '2022-06-30',
    })
    expect(
      parsearDescripcion(
        '- ESTADOS CONTABLES - NIIF PARA BANCOS Y ENTIDADES FINANCIERAS',
      ),
    ).toEqual({
      formulario: 'bancos',
      norma: null,
      tipo: null,
      periodicidad: null,
      fechaCierre: null,
    })
    expect(
      parsearDescripcion(
        'NORMA CONTABLE: NIIF - TIPO BALANCE: INDIVIDUAL - PERIODICIDAD: 4 - ESTADOS CONTABLES - NIIF',
      ).periodicidad,
    ).toBe('especial')
  })
})

describe('ficha de una presentación', () => {
  it('interpreta el formulario general', () => {
    const datos = parsearPresentacion(extraerXml(ficha()))
    expect(datos).toMatchObject({
      tipo: 'consolidado',
      periodicidad: 'trimestral',
      fechaCierre: '2026-09-30',
      fechaDesde: null,
      moneda: '7',
      unidad: 'Miles de $',
      extras: {
        empleados: 8025,
        cantidadAcciones: 639413408,
        auditor: 'PEREZ',
        estudioAuditor: 'Price & Co.',
      },
    })
    expect(datos.cuentas).toHaveLength(10)
    expect(datos.cuentas[1]).toEqual({
      codigo: '1999999',
      rubro: 'TOTAL DEL ACTIVO',
      monto: '1000.00',
    })
  })

  it('usa el último juego de cuentas cuando se acumulan períodos', () => {
    const anterior = CUENTAS.map(([c, r]) => [c, r, '7.00'])
    const { cuentas } = parsearPresentacion(
      extraerXml(ficha({ cuentas: [...anterior, ...CUENTAS] })),
    )
    expect(cuentas).toHaveLength(CUENTAS.length)
    expect(cuentas[1].monto).toBe('1000.00')
  })

  it('no confía en las etiquetas del formulario PyME', () => {
    expect(parsearPresentacion(FICHA_PYME)).toMatchObject({
      tipo: 'individual',
      periodicidad: 'anual',
      fechaCierre: '2025-12-31',
      moneda: '7',
      extras: { auditor: 'GOMEZ', estudioAuditor: 'ESTUDIO' },
    })
  })

  it('distingue una página sin datos', () => {
    expect(extraerXml('<html>Error</html>')).toBeNull()
  })
})

it('lee todas las filas de regímenes aunque el rango declarado sea menor', () => {
  const hoja = XLSX.utils.aoa_to_sheet([
    ['', 'Reporte'],
    ['CUIT', 'Sociedad', 'Categoria', 'Estado'],
    ['30500010084', 'Banco Macro SA', 'Régimen General', 'En Oferta Pública'],
  ])
  const libro = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(libro, hoja, 'A')
  hoja['!ref'] = 'A1:D3'
  expect(
    parsearRegimenes(XLSX.write(libro, { type: 'buffer', bookType: 'xlsx' })),
  ).toEqual([
    {
      cuit: '30500010084',
      nombre: 'Banco Macro SA',
      categoria: 'Régimen General',
      estado: 'En Oferta Pública',
    },
  ])
})
