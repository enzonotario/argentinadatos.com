import { describe, expect, it } from 'vitest'
import {
  aliasDepartamentoSnic,
  esCodigoNoGeografico,
} from '@/seguridad/normalizacion/aliasDepartamentos.js'
import { codigosHoja } from '@/seguridad/normalizacion/codigosHoja.js'
import {
  crearAcumuladorDelitos,
  incorporarFilaSnic,
  materializarAnio,
} from '@/seguridad/normalizacion/agregarDelitos.js'
import { parsearLineaCsv } from '@/seguridad/parseo/parsearCsv.js'

describe('aliasDepartamentoSnic', () => {
  it('maps CABA SNIC Comuna 1 to Georef 02007', () => {
    expect(aliasDepartamentoSnic('02001')).toBe('02007')
    expect(aliasDepartamentoSnic('02007')).toBe('02049')
    expect(aliasDepartamentoSnic('02015')).toBe('02105')
  })

  it('maps Quilmes, Chascomús, Río Grande and Ushuaia', () => {
    expect(aliasDepartamentoSnic('06058')).toBe('06658')
    expect(aliasDepartamentoSnic('06658')).toBe('06658')
    expect(aliasDepartamentoSnic('06217')).toBe('06218')
    expect(aliasDepartamentoSnic('94007')).toBe('94008')
    expect(aliasDepartamentoSnic('94014')).toBe('94015')
  })

  it('does not treat INDEC CABA codes as SNIC aliases when already geographic', () => {
    expect(aliasDepartamentoSnic('02105')).toBe('02105')
  })
})

describe('codigosHoja', () => {
  it('drops parent 29 in 2016 when children exist', () => {
    const hojas = codigosHoja(['1', '29', '29_1', '29_8'])
    expect(hojas.has('29')).toBe(false)
    expect(hojas.has('29_1')).toBe(true)
    expect(hojas.has('1')).toBe(true)
  })
})

describe('agregar delitos', () => {
  const ids = new Set(['02007', '06658', '06218', '94008', '94015', '42007'])

  it('sends undetermined and La Pampa 2021 zones to residual', () => {
    const acumulador = crearAcumuladorDelitos()
    incorporarFilaSnic(
      acumulador,
      {
        anio: '2021',
        departamento_id: '42001',
        codigo_delito_snic_id: '1',
        codigo_delito_snic_nombre: 'Homicidios dolosos',
        cantidad_hechos: '4',
        cantidad_victimas: '4',
      },
      ids,
    )
    incorporarFilaSnic(
      acumulador,
      {
        anio: '2021',
        departamento_id: '02999',
        codigo_delito_snic_id: '1',
        codigo_delito_snic_nombre: 'Homicidios dolosos',
        cantidad_hechos: '3',
        cantidad_victimas: '3',
      },
      ids,
    )
    incorporarFilaSnic(
      acumulador,
      {
        anio: '2021',
        departamento_id: '02001',
        codigo_delito_snic_id: '1',
        codigo_delito_snic_nombre: 'Homicidios dolosos',
        cantidad_hechos: '10',
        cantidad_victimas: '11',
      },
      ids,
    )

    const anio = materializarAnio(acumulador, 2021, {
      poblacionPorId: new Map([['02007|2021', 250000]]),
    })

    expect(anio.residual.hechos).toBe(7)
    expect(anio.departamentos).toHaveLength(1)
    expect(anio.departamentos[0].id).toBe('02007')
    expect(anio.departamentos[0].total.hechos).toBe(10)
    expect(anio.departamentos[0].total.tasa).toBe(4)
  })

  it('does not double-count parent 29 in yearly totals', () => {
    const acumulador = crearAcumuladorDelitos()
    for (const [tipo, hechos] of [
      ['29', '100'],
      ['29_1', '7'],
      ['1', '3'],
    ]) {
      incorporarFilaSnic(
        acumulador,
        {
          anio: '2016',
          departamento_id: '06658',
          codigo_delito_snic_id: tipo,
          codigo_delito_snic_nombre: tipo,
          cantidad_hechos: hechos,
          cantidad_victimas: hechos,
        },
        ids,
      )
    }

    const anio = materializarAnio(acumulador, 2016)
    expect(anio.departamentos[0].total.hechos).toBe(10)
    expect(anio.totales.hechos).toBe(10)
    expect(anio.departamentos[0].tipos['1']).toEqual({ hechos: 3, tasa: null })
  })

  it('excludes parent 29 from residual totals in 2016', () => {
    const acumulador = crearAcumuladorDelitos()
    incorporarFilaSnic(
      acumulador,
      {
        anio: '2016',
        departamento_id: '02999',
        codigo_delito_snic_id: '29',
        codigo_delito_snic_nombre: 'Otras leyes',
        cantidad_hechos: '50',
        cantidad_victimas: '50',
      },
      ids,
    )
    incorporarFilaSnic(
      acumulador,
      {
        anio: '2016',
        departamento_id: '02999',
        codigo_delito_snic_id: '29_1',
        codigo_delito_snic_nombre: 'Residuos',
        cantidad_hechos: '4',
        cantidad_victimas: '4',
      },
      ids,
    )

    const anio = materializarAnio(acumulador, 2016)
    expect(anio.residual.hechos).toBe(4)
    expect(anio.totales.hechos).toBe(4)
  })
})

describe('parsearLineaCsv', () => {
  it('parses quoted semicolon rows', () => {
    expect(parsearLineaCsv('"2000";"02";"CABA"')).toEqual([
      '2000',
      '02',
      'CABA',
    ])
  })
})

describe('esCodigoNoGeografico', () => {
  it('flags undetermined department codes', () => {
    expect(esCodigoNoGeografico('02999')).toBe(true)
    expect(esCodigoNoGeografico('2699926')).toBe(true)
    expect(esCodigoNoGeografico('82084')).toBe(false)
  })
})
