import { describe, expect, it } from 'vitest'
import {
  CAUCIONES_COLLECTION,
  classifyCaucionMoneda,
  createMemoryPocketBaseClient,
  deriveFechaOperacion,
  fechaOperacionHoy,
  impliedFechaOperacion,
  isCaucionPlazoCoherent,
  mergeTasaMinMaxDia,
  prepareCaucionesSnapshot,
  replaceCauciones,
  resetMemoryPocketBaseStores,
  resolveCaucionMoneda,
  buildExistingMinMaxBySerie,
  migrations,
} from '@argentinadatos/pocketbase'

describe('worker cauciones schema', () => {
  it('defines normalized cauciones fields', () => {
    expect(CAUCIONES_COLLECTION.name).toBe('cauciones')
    expect(CAUCIONES_COLLECTION.type).toBe('base')
    expect(CAUCIONES_COLLECTION.listRule).toBeNull()
    expect(CAUCIONES_COLLECTION.fields.map(f => f.name)).toEqual([
      'plazo',
      'montoContado',
      'tasaActual',
      'tasaMinDia',
      'tasaMaxDia',
      'fechaOperacion',
      'fechaVencimiento',
      'moneda',
      'fechaActualizacion',
    ])
  })
})

describe('pocketbase migrations registry', () => {
  it('incluye la migración de cauciones al inicio del registry', () => {
    const ids = migrations.map(m => m.id)
    expect(ids[0]).toBe('002_cauciones')
    expect(ids).toContain('003_letras')
    expect(ids).toContain('009_congreso')
  })
})

describe('classifyCaucionMoneda', () => {
  it('splits ARS vs USD by tasa gap', () => {
    expect(classifyCaucionMoneda(18.5)).toBe('ars')
    expect(classifyCaucionMoneda(25)).toBe('ars')
    expect(classifyCaucionMoneda(1.25)).toBe('usd')
    expect(classifyCaucionMoneda(2.95)).toBe('usd')
    expect(classifyCaucionMoneda(9.99)).toBe('usd')
    expect(classifyCaucionMoneda(10)).toBe('ars')
  })
})

describe('resolveCaucionMoneda', () => {
  it('usa la moneda de la API aunque la TNA caiga del otro lado del umbral', () => {
    expect(resolveCaucionMoneda({ moneda: 'ARS', tasaPromedio: 0.4 })).toBe(
      'ars',
    )
    expect(resolveCaucionMoneda({ moneda: 'usd', tasaPromedio: 25 })).toBe(
      'usd',
    )
  })

  it('si no hay moneda, sigue infiriendo por la TNA', () => {
    expect(resolveCaucionMoneda({ tasaPromedio: 0.4 })).toBe('usd')
    expect(resolveCaucionMoneda({ tasaActual: 19 })).toBe('ars')
  })
})

describe('mergeTasaMinMaxDia', () => {
  it('reinicia el rango si cambió el día de operación', () => {
    expect(
      mergeTasaMinMaxDia({
        existing: {
          tasaMinDia: 18,
          tasaMaxDia: 28.5,
          fechaOperacion: '2026-08-21',
        },
        snapshotTasas: [20, 22],
        fechaOperacion: '2026-08-22',
      }),
    ).toEqual({
      tasaMinDia: 20,
      tasaMaxDia: 22,
      fechaOperacion: '2026-08-22',
    })
  })

  it('ensancha min/max dentro del mismo día', () => {
    expect(
      mergeTasaMinMaxDia({
        existing: {
          tasaMinDia: 18,
          tasaMaxDia: 25,
          fechaOperacion: '2026-08-22',
        },
        snapshotTasas: [19, 28.5],
        fechaOperacion: '2026-08-22',
      }),
    ).toEqual({
      tasaMinDia: 18,
      tasaMaxDia: 28.5,
      fechaOperacion: '2026-08-22',
    })
  })
})

describe('buildExistingMinMaxBySerie', () => {
  it('agrupa por moneda+plazo', () => {
    const map = buildExistingMinMaxBySerie([
      {
        moneda: 'ars',
        plazo: 2,
        tasaMinDia: 18,
        tasaMaxDia: 20,
        fechaOperacion: '2026-08-22',
      },
      {
        moneda: 'ars',
        plazo: 2,
        tasaMinDia: 17,
        tasaMaxDia: 22,
        fechaOperacion: '2026-08-22',
      },
    ])
    expect(map.get('ars:2')).toEqual({
      tasaMinDia: 17,
      tasaMaxDia: 22,
      fechaOperacion: '2026-08-22',
    })
  })
})

describe('fechaOperacionHoy', () => {
  it('devuelve YYYY-MM-DD', () => {
    expect(fechaOperacionHoy(new Date('2026-08-22T15:00:00.000Z'))).toMatch(
      /^\d{4}-\d{2}-\d{2}$/,
    )
  })
})

describe('deriveFechaOperacion / coherencia IOL', () => {
  const iolTitulos = [
    {
      plazo: 1,
      montoContado: 5883015385726,
      tasaPromedio: 20.5,
      fechaVencimiento: '2026-09-11T00:00:00',
    },
    {
      plazo: 40,
      montoContado: 148034045,
      tasaPromedio: 20.2,
      fechaVencimiento: '2026-10-20T00:00:00',
    },
    {
      plazo: 160,
      montoContado: 811612,
      tasaPromedio: 20.3,
      fechaVencimiento: '2026-09-18T00:00:00',
    },
    {
      plazo: 4,
      montoContado: 20037442972,
      tasaPromedio: 20.6,
      fechaVencimiento: '2026-09-14T00:00:00',
    },
    {
      plazo: 8,
      montoContado: 646641481,
      tasaPromedio: 20,
      fechaVencimiento: '2026-09-18T00:00:00',
    },
    {
      plazo: 44,
      montoContado: 100,
      tasaPromedio: 1.25,
      fechaVencimiento: '2026-09-22T00:00:00',
    },
  ]

  it('infiere vencimiento − plazo', () => {
    expect(impliedFechaOperacion('2026-09-11T00:00:00', 1)).toBe('2026-09-10')
    expect(impliedFechaOperacion('2026-10-20T00:00:00', 40)).toBe('2026-09-10')
    expect(impliedFechaOperacion('2026-09-18T00:00:00', 160)).toBe('2026-04-11')
  })

  it('elige la rueda modal reciente (no “hoy” ni outliers +160)', () => {
    expect(
      deriveFechaOperacion(iolTitulos, {
        now: new Date('2026-09-17T18:00:00.000Z'),
      }),
    ).toBe('2026-09-10')
  })

  it('acepta series coherentes con la rueda y rechaza plazos inflados', () => {
    const fechaOperacion = '2026-09-10'
    expect(
      isCaucionPlazoCoherent(1, fechaOperacion, '2026-09-11T00:00:00'),
    ).toBe(true)
    expect(
      isCaucionPlazoCoherent(40, fechaOperacion, '2026-10-20T00:00:00'),
    ).toBe(true)
    expect(
      isCaucionPlazoCoherent(160, fechaOperacion, '2026-09-18T00:00:00'),
    ).toBe(false)
    expect(
      isCaucionPlazoCoherent(44, fechaOperacion, '2026-09-22T00:00:00'),
    ).toBe(false)
  })

  it('toma la rueda del próximo día hábil cuando el vencimiento ya está cargado', () => {
    expect(
      deriveFechaOperacion(
        [
          { plazo: 1, fechaVencimiento: '2026-12-18T00:00:00' },
          { plazo: 4, fechaVencimiento: '2026-12-21T00:00:00' },
        ],
        { now: new Date('2026-12-16T23:00:00.000Z') },
      ),
    ).toBe('2026-12-17')
  })

  it('cae a hoy si no hay consenso reciente', () => {
    expect(
      deriveFechaOperacion(
        [
          {
            plazo: 160,
            fechaVencimiento: '2026-09-18T00:00:00',
          },
        ],
        { now: new Date('2026-09-17T18:00:00.000Z') },
      ),
    ).toBe('2026-09-17')
  })

  it('si el vencimiento está corrido, publica el cluster con la rueda de hoy', () => {
    const snapshot = prepareCaucionesSnapshot(
      [
        {
          plazo: 3,
          montoContado: 6889472818959,
          tasaPromedio: 14,
          fechaVencimiento: '2026-09-28T00:00:00',
        },
        {
          plazo: 4,
          montoContado: 21319744857,
          tasaPromedio: 17.5,
          fechaVencimiento: '2026-09-28T00:00:00',
        },
        {
          plazo: 32,
          montoContado: 1693998170,
          tasaPromedio: 24,
          fechaVencimiento: '2026-10-26T00:00:00',
        },
        {
          plazo: 162,
          montoContado: 2000000,
          tasaPromedio: 20.6,
          fechaVencimiento: '2026-10-26T00:00:00',
        },
      ],
      { now: new Date('2026-10-25T20:00:00.000Z') },
    )

    expect(snapshot.fechasCorridas).toBe(true)
    expect(snapshot.fechaOperacion).toBe('2026-10-25')
    expect(snapshot.titulos.map(t => t.plazo).sort((a, b) => a - b)).toEqual([
      3, 4, 32,
    ])
    expect(snapshot.titulos.find(t => t.plazo === 3)?.fechaVencimiento).toBe(
      '2026-10-28T00:00:00',
    )
  })

  it('no reescribe vencimientos cuando la rueda reciente cierra', () => {
    const snapshot = prepareCaucionesSnapshot(iolTitulos, {
      now: new Date('2026-09-17T18:00:00.000Z'),
    })
    expect(snapshot.fechasCorridas).toBe(false)
    expect(snapshot.fechaOperacion).toBe('2026-09-10')
    expect(snapshot.titulos.map(t => t.plazo).sort((a, b) => a - b)).toEqual([
      1, 4, 8, 40,
    ])
  })
})

describe('replaceCauciones moneda', () => {
  it('guarda la moneda de la API aunque la TNA contradiga el umbral', async () => {
    resetMemoryPocketBaseStores()
    const pb = createMemoryPocketBaseClient({
      scope: 'memory://cauciones-moneda',
    })
    await pb.createCollection({ name: 'cauciones', type: 'base', fields: [] })

    const result = await replaceCauciones(
      {
        titulos: [
          {
            plazo: 1,
            montoContado: 4_780_514_224,
            tasaPromedio: 0.4,
            fechaVencimiento: '2026-12-18T00:00:00',
            moneda: 'ars',
          },
          {
            plazo: 1,
            montoContado: 57_119,
            tasaPromedio: 25,
            fechaVencimiento: '2026-12-18T00:00:00',
            moneda: 'usd',
          },
        ],
      },
      pb,
      { now: new Date('2026-12-16T23:00:00.000Z') },
    )

    expect(result.byMoneda).toEqual({ ars: 1, usd: 1 })
    expect(result.fechaOperacion).toBe('2026-12-17')
    const rows = await pb.listRecords('cauciones', { sort: 'moneda' })
    expect(rows.items.map(row => [row.moneda, row.tasaActual])).toEqual([
      ['ars', 0.4],
      ['usd', 25],
    ])
  })
})
