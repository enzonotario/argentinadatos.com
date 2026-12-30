import { describe, expect, it } from 'vitest'
import {
  construirEntidad,
  presentacionDesdeDetalle,
} from '@/finanzas/balances/construirBalances.js'
import { CUENTAS, comoObjetos, presentacion } from './ayudas.js'

const ENTIDAD = {
  cuit: '30500010084',
  nombre: 'Banco Macro SA',
  categoria: null,
  estado: null,
}
const construir = (...ps) => construirEntidad(ENTIDAD, ps)
const advertencias = extra =>
  construir(presentacion(extra)).historial.presentaciones[0].advertencias
const conActivo = (valor, extra) =>
  presentacion({
    ...extra,
    cuentas: comoObjetos([
      ['1999999', 'ACTIVO', String(valor)],
      ['2999999', 'PASIVO Y PN', String(valor)],
    ]),
  })

describe('construirEntidad', () => {
  it('publica importes en pesos y no convierte los índices', () => {
    const { historial, detalles } = construir(presentacion())
    expect(historial.presentaciones[0]).toMatchObject({
      moneda: 'ARS',
      activo: 1000000,
      pasivo: 600000,
      patrimonioNeto: 400000,
      resultado: -20000,
      resultadoIntegral: 0,
      roe: -0.05,
      roa: -0.02,
      vigente: true,
      advertencias: [],
    })
    const montos = Object.fromEntries(
      detalles[0].cuentas.map(c => [c.codigo, c.monto]),
    )
    expect(montos).toMatchObject({
      8000000: 1.25,
      8000003: 30000,
      8000006: 0.86,
    })
  })

  it('usa el resultado final en los formularios con ganancia ordinaria', () => {
    const conResultados = (...filas) =>
      construir(
        presentacion({
          cuentas: comoObjetos([
            ...CUENTAS.filter(([codigo]) => !/^30[49]/.test(codigo)),
            ...filas,
          ]),
        }),
      ).historial.presentaciones[0]

    expect(
      conResultados(
        ['3049999', 'GANANCIA (PERDIDA) ORDINARIA', '-38'],
        ['3061900', 'RESULTADOS EXTRAORDINARIOS', '78'],
        ['3099999', 'GANANCIA (PERDIDA) DEL EJERCICIO', '40'],
      ),
    ).toMatchObject({ resultado: 40000, roe: 0.1 })
    expect(
      conResultados(['3099999', 'GANANCIA (PERDIDA) DEL EJERCICIO', '40']),
    ).toMatchObject({ resultado: 40000 })
    expect(
      conResultados(
        ['3049999', 'BENEFICIOS AL PERSONAL', '-5'],
        ['3099999', 'DEPRECIACIONES Y AMORTIZACIONES', '-6'],
      ),
    ).toMatchObject({ resultado: null, resultadoIntegral: null })
  })

  describe('EBIT y EBITDA', () => {
    const operativos = ({ operativo, ebit, ebitda, amortizaciones = 0 }) => {
      const cuentas = comoObjetos([
        ...CUENTAS.filter(([codigo]) => codigo !== '8000003'),
        ['3000100', 'INGRESOS DE ACTIVIDADES ORDINARIAS', '500'],
        [
          '3019999',
          'GANANCIA (PERDIDA) DE ACTIVIDADES OPERATIVAS',
          String(operativo),
        ],
        ['3011600', 'DEPRECIACIONES Y AMORTIZACIONES', String(-amortizaciones)],
        ['8000003', 'EBIT', String(ebit)],
        ['8000004', 'EBITDA', String(ebitda)],
      ])
      const { ingresos, ...resto } = construir(presentacion({ cuentas }))
        .historial.presentaciones[0]
      expect(ingresos).toBe(500000)
      return [resto.ebit, resto.ebitda]
    }

    it('usa el resultado operativo y le suma las amortizaciones', () => {
      expect(
        operativos({
          operativo: 100,
          ebit: 100,
          ebitda: 140,
          amortizaciones: 5,
        }),
      ).toEqual([100000, 140000])
    })

    it('mantiene la definición si la entidad informa otro EBIT', () => {
      expect(operativos({ operativo: 100, ebit: 120, ebitda: 160 })).toEqual([
        100000, 140000,
      ])
    })

    it('admite que falte el EBIT informado', () => {
      expect(operativos({ operativo: 100, ebit: 0, ebitda: 160 })).toEqual([
        100000, 160000,
      ])
    })

    it.each([
      ['no informado', { operativo: 100, ebit: 0, ebitda: 0 }],
      ['cruzado con el EBIT', { operativo: 100, ebit: 160, ebitda: 100 }],
      [
        'sin sumar las amortizaciones',
        { operativo: 100, ebit: 100, ebitda: 100, amortizaciones: 20 },
      ],
      ['mayor que el activo', { operativo: 100, ebit: 100, ebitda: 99000 }],
      ['en otra unidad', { operativo: -100, ebit: 0, ebitda: -0.1 }],
      [
        'con un EBIT en otra unidad',
        { operativo: 100, ebit: 0.1, ebitda: 0.2 },
      ],
    ])('no publica un EBITDA %s', (_, datos) => {
      expect(operativos(datos)).toEqual([datos.operativo * 1000, null])
    })

    it('no los calcula para bancos', () => {
      const cuentas = comoObjetos([
        ...CUENTAS,
        ['3000100', 'INGRESOS FINANCIEROS', '500'],
        ['3009999', 'INGRESO OPERATIVO NETO', '100'],
        ['8000004', 'EBITDA', '140'],
      ])
      expect(
        construir(presentacion({ formulario: 'bancos', cuentas })).historial
          .presentaciones[0],
      ).toMatchObject({ ingresos: null, ebit: null, ebitda: null })
    })
  })

  it('reconoce los miles cuando la CNV pierde la coma decimal', () => {
    const { historial } = construir(
      conActivo('569.70700', { unidad: 'Millones de $' }),
    )
    expect(historial.presentaciones[0].activo).toBe(569707000000)
  })

  it('deja vigente la última presentación que tiene cuentas', () => {
    const { historial, ultimo } = construir(
      presentacion({ id: 1, fechaPublicacion: '2026-11-01T10:00:00-03:00' }),
      presentacion({ id: 2, fechaPublicacion: '2026-11-02T10:00:00-03:00' }),
      presentacion({
        id: 3,
        fechaPublicacion: '2026-11-03T10:00:00-03:00',
        cuentas: [],
      }),
    )
    expect(historial.presentaciones.map(p => [p.id, p.vigente])).toEqual([
      [3, false],
      [2, true],
      [1, false],
    ])
    expect(ultimo.id).toBe(2)
  })

  it('una presentación sin montos legibles no reemplaza a una completa', () => {
    const { ultimo } = construir(
      presentacion({ id: 1 }),
      presentacion({
        id: 2,
        cuentas: comoObjetos(CUENTAS.map(([c, r]) => [c, r, 'N/A'])),
      }),
    )
    expect(ultimo.id).toBe(1)
  })

  it('no agrupa presentaciones sin fecha de cierre', () => {
    const { historial } = construir(
      presentacion({ id: 1, fechaCierre: null }),
      presentacion({ id: 2, fechaCierre: null }),
    )
    expect(historial.presentaciones.every(p => p.vigente)).toBe(true)
  })

  it('prefiere el consolidado del último cierre y descarta cierres futuros', () => {
    const { ultimo } = construir(
      presentacion({ id: 1, tipo: 'individual' }),
      presentacion({ id: 2 }),
      presentacion({ id: 3, fechaCierre: '2027-09-30' }),
      presentacion({ id: 4, fechaCierre: '2026-06-30' }),
    )
    expect(ultimo.id).toBe(2)
  })

  it('advierte sin alterar los datos', () => {
    expect(advertencias({ cuentas: [] })).toEqual(['sin_cuentas'])
    expect(advertencias({ unidad: 'Otra' })).toEqual(['unidad_desconocida'])
    expect(advertencias({ moneda: '36' })).toEqual(['moneda_sospechosa'])
    expect(advertencias({ fechaCierre: '2026-11-12' })).toEqual([
      'cierre_no_es_fin_de_mes',
    ])
    expect(advertencias({ fechaCierre: null })).toEqual(['sin_fecha_cierre'])
    expect(advertencias({ fechaCierre: '2026-12-31' })).toEqual([
      'cierre_posterior_a_publicacion',
    ])
    expect(
      advertencias({
        cuentas: comoObjetos(
          CUENTAS.map(([c, r, m]) =>
            c === '2399999' || c === '2999999' ? [c, r, '900'] : [c, r, m],
          ),
        ),
      }),
    ).toEqual(['no_cuadra'])
  })

  it('no acusa a los vecinos de un cierre mal informado', () => {
    const { historial } = construir(
      conActivo(1000000, { id: 1, fechaCierre: '2026-03-31' }),
      conActivo(1000, { id: 2, fechaCierre: '2026-06-30' }),
      conActivo(1000000, { id: 3, fechaCierre: '2026-09-30' }),
    )
    expect(
      historial.presentaciones
        .filter(p => p.advertencias.includes('unidad_sospechosa'))
        .map(p => p.id),
    ).toEqual([2])
  })

  it('detecta un cierre informado en otra unidad', () => {
    const { historial } = construir(
      conActivo(1000, { id: 1, fechaCierre: '2025-12-31' }),
      conActivo(1100000, { id: 2, fechaCierre: '2026-03-31' }),
      conActivo(1200, { id: 3, fechaCierre: '2026-06-30' }),
      conActivo(1300, { id: 4, fechaCierre: '2026-09-30' }),
    )
    expect(
      historial.presentaciones
        .filter(p => p.advertencias.includes('unidad_sospechosa'))
        .map(p => p.id),
    ).toEqual([2])
  })

  it('recupera los datos crudos desde el detalle publicado', () => {
    const original = presentacion()
    const [detalle] = construir(original).detalles
    expect(
      presentacionDesdeDetalle(JSON.parse(JSON.stringify(detalle))),
    ).toEqual(original)
  })
})
