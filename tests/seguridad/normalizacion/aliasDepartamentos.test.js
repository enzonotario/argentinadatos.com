import { describe, expect, it } from 'vitest'
import {
  aliasDepartamentoSnic,
  esCodigoNoGeografico,
  esDepartamentoSinDeterminar,
  provinciaIdValidaDesdeDepartamento,
} from '@/seguridad/normalizacion/aliasDepartamentos.js'
import { codigosHoja } from '@/seguridad/normalizacion/codigosHoja.js'
import {
  crearAcumuladorDelitos,
  crearSeriesDelitos,
  incorporarAnioEnSeries,
  incorporarFilaSnic,
  materializarAnio,
  materializarProvincias,
  serializarSerieUnidad,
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

  it('keeps undetermined and La Pampa 2021 zones in department residual', () => {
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

    const provincias = materializarProvincias(
      anio,
      new Map([['02007|2021', 250000]]),
    )
    const caba = provincias.provincias.find(item => item.id === '02')
    const laPampa = provincias.provincias.find(item => item.id === '42')
    expect(caba.tipos['1'].hechos).toBe(13)
    expect(laPampa.tipos['1'].hechos).toBe(4)
    expect(provincias.residual.hechos).toBe(0)
    expect(provincias.totales.hechos).toBe(17)
  })

  it('imputes a La Pampa zone code to the province without inventing a department', () => {
    const acumulador = crearAcumuladorDelitos()
    incorporarFilaSnic(
      acumulador,
      {
        anio: '2010',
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
        anio: '2010',
        departamento_id: '42007',
        codigo_delito_snic_id: '1',
        codigo_delito_snic_nombre: 'Homicidios dolosos',
        cantidad_hechos: '1',
        cantidad_victimas: '1',
      },
      ids,
    )

    const departamentos = materializarAnio(acumulador, 2010, {
      poblacionPorId: new Map([['42007|2010', 100000]]),
    })
    expect(departamentos.departamentos).toHaveLength(1)
    expect(departamentos.departamentos[0].id).toBe('42007')
    expect(departamentos.departamentos[0].tipos['1'].hechos).toBe(1)
    expect(departamentos.residual.hechos).toBe(4)
    expect(departamentos.totales.hechos).toBe(5)

    const provincias = materializarProvincias(
      departamentos,
      new Map([['42007|2010', 100000]]),
    )
    const laPampa = provincias.provincias.find(item => item.id === '42')
    expect(laPampa.tipos['1']).toEqual({
      hechos: 5,
      victimas: 5,
      tasa: 5,
    })
    expect(laPampa.total).toEqual({ hechos: 5, victimas: 5, tasa: 5 })
    expect(provincias.residual.hechos).toBe(0)
    expect(provincias.totales.hechos).toBe(5)
  })

  it('imputes Chubut 2699926 to province 26 because the prefix is valid', () => {
    const acumulador = crearAcumuladorDelitos()
    const idsChubut = new Set(['26007'])
    incorporarFilaSnic(
      acumulador,
      {
        anio: '2023',
        departamento_id: '26007',
        codigo_delito_snic_id: '1',
        codigo_delito_snic_nombre: 'Homicidios dolosos',
        cantidad_hechos: '29',
        cantidad_victimas: '29',
      },
      idsChubut,
    )
    incorporarFilaSnic(
      acumulador,
      {
        anio: '2023',
        departamento_id: '2699926',
        codigo_delito_snic_id: '1',
        codigo_delito_snic_nombre: 'Homicidios dolosos',
        cantidad_hechos: '1',
        cantidad_victimas: '1',
      },
      idsChubut,
    )

    const departamentos = materializarAnio(acumulador, 2023)
    expect(departamentos.departamentos.map(item => item.id)).toEqual(['26007'])
    expect(departamentos.residual.hechos).toBe(1)

    const provincias = materializarProvincias(departamentos, new Map())
    const chubut = provincias.provincias.find(item => item.id === '26')
    expect(chubut.tipos['1'].hechos).toBe(30)
    expect(provincias.residual.hechos).toBe(0)
    expect(provincias.totales.hechos).toBe(30)
  })

  it('keeps codes without a valid province prefix in the national residual', () => {
    const acumulador = crearAcumuladorDelitos()
    incorporarFilaSnic(
      acumulador,
      {
        anio: '2021',
        departamento_id: '99999',
        codigo_delito_snic_id: '1',
        codigo_delito_snic_nombre: 'Homicidios dolosos',
        cantidad_hechos: '6',
        cantidad_victimas: '6',
      },
      ids,
    )

    const departamentos = materializarAnio(acumulador, 2021)
    const provincias = materializarProvincias(departamentos, new Map())
    expect(departamentos.residual.hechos).toBe(6)
    expect(provincias.provincias).toHaveLength(0)
    expect(provincias.residual.hechos).toBe(6)
    expect(provincias.totales.hechos).toBe(6)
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
    expect(anio.departamentos[0].tipos['1']).toEqual({
      hechos: 3,
      victimas: 3,
      tasa: null,
    })
  })

  it('emits victims per crime type for departments and provinces', () => {
    const acumulador = crearAcumuladorDelitos()
    incorporarFilaSnic(
      acumulador,
      {
        anio: '2024',
        departamento_id: '06658',
        codigo_delito_snic_id: '1',
        codigo_delito_snic_nombre: 'Homicidios dolosos',
        cantidad_hechos: '4',
        cantidad_victimas: '5',
      },
      ids,
    )
    incorporarFilaSnic(
      acumulador,
      {
        anio: '2024',
        departamento_id: '06218',
        codigo_delito_snic_id: '1',
        codigo_delito_snic_nombre: 'Homicidios dolosos',
        cantidad_hechos: '2',
        cantidad_victimas: '3',
      },
      ids,
    )
    incorporarFilaSnic(
      acumulador,
      {
        anio: '2024',
        departamento_id: '02999',
        codigo_delito_snic_id: '1',
        codigo_delito_snic_nombre: 'Homicidios dolosos',
        cantidad_hechos: '1',
        cantidad_victimas: '2',
      },
      ids,
    )

    const departamentos = materializarAnio(acumulador, 2024, {
      poblacionPorId: new Map([
        ['06658|2024', 200000],
        ['06218|2024', 100000],
      ]),
    })
    const quilmes = departamentos.departamentos.find(item => item.id === '06658')

    expect(quilmes.tipos['1']).toEqual({
      hechos: 4,
      victimas: 5,
      tasa: 2,
    })
    expect(quilmes.total).toEqual({ hechos: 4, victimas: 5, tasa: 2 })
    expect(departamentos.residual).toEqual({
      hechos: 1,
      victimas: 2,
      nota: departamentos.residual.nota,
    })

    const provincias = materializarProvincias(
      departamentos,
      new Map([
        ['06658|2024', 200000],
        ['06218|2024', 100000],
      ]),
    )
    const buenosAires = provincias.provincias.find(item => item.id === '06')
    const caba = provincias.provincias.find(item => item.id === '02')

    expect(buenosAires.tipos['1']).toEqual({
      hechos: 6,
      victimas: 8,
      tasa: 2,
    })
    expect(buenosAires.total).toEqual({ hechos: 6, victimas: 8, tasa: 2 })
    expect(caba.tipos['1']).toEqual({
      hechos: 1,
      victimas: 2,
      tasa: null,
    })
    expect(provincias.residual.hechos).toBe(0)
    expect(provincias.totales.hechos).toBe(7)
  })

  it('attributes Salta XX999 homicides to the province without inventing a department', () => {
    const acumulador = crearAcumuladorDelitos()
    const idsSalta = new Set(['66028', '66007'])
    incorporarFilaSnic(
      acumulador,
      {
        anio: '2000',
        departamento_id: '66028',
        codigo_delito_snic_id: '1',
        codigo_delito_snic_nombre: 'Homicidios dolosos',
        cantidad_hechos: '0',
        cantidad_victimas: '0',
      },
      idsSalta,
    )
    incorporarFilaSnic(
      acumulador,
      {
        anio: '2000',
        departamento_id: '66999',
        codigo_delito_snic_id: '1',
        codigo_delito_snic_nombre: 'Homicidios dolosos',
        cantidad_hechos: '40',
        cantidad_victimas: '40',
      },
      idsSalta,
    )
    incorporarFilaSnic(
      acumulador,
      {
        anio: '2000',
        departamento_id: '66999',
        codigo_delito_snic_id: '5',
        codigo_delito_snic_nombre: 'Lesiones dolosas',
        cantidad_hechos: '12',
        cantidad_victimas: '12',
      },
      idsSalta,
    )

    const departamentos = materializarAnio(acumulador, 2000, {
      poblacionPorId: new Map([['66028|2000', 500000]]),
    })
    expect(departamentos.departamentos).toHaveLength(1)
    expect(departamentos.departamentos[0].id).toBe('66028')
    expect(departamentos.departamentos[0].tipos['1'].hechos).toBe(0)
    expect(departamentos.residual.hechos).toBe(52)
    expect(departamentos.totales.hechos).toBe(52)

    const provincias = materializarProvincias(
      departamentos,
      new Map([['66028|2000', 500000]]),
    )
    const salta = provincias.provincias.find(item => item.id === '66')
    expect(salta.tipos['1']).toEqual({
      hechos: 40,
      victimas: 40,
      tasa: 8,
    })
    expect(salta.tipos['5'].hechos).toBe(12)
    expect(salta.total).toEqual({ hechos: 52, victimas: 52, tasa: 10.4 })
    expect(provincias.residual.hechos).toBe(0)
    expect(provincias.totales.hechos).toBe(52)
  })

  it('builds per-unit series that match yearly outputs', () => {
    const acumulador = crearAcumuladorDelitos()
    const idsGeo = ids
    const filas = [
      {
        anio: '2023',
        departamento_id: '06658',
        codigo_delito_snic_id: '1',
        codigo_delito_snic_nombre: 'Homicidios dolosos',
        cantidad_hechos: '3',
        cantidad_victimas: '4',
      },
      {
        anio: '2024',
        departamento_id: '06658',
        codigo_delito_snic_id: '1',
        codigo_delito_snic_nombre: 'Homicidios dolosos',
        cantidad_hechos: '5',
        cantidad_victimas: '6',
      },
      {
        anio: '2024',
        departamento_id: '02001',
        codigo_delito_snic_id: '5',
        codigo_delito_snic_nombre: 'Lesiones dolosas',
        cantidad_hechos: '8',
        cantidad_victimas: '9',
      },
    ]

    for (const fila of filas) {
      incorporarFilaSnic(acumulador, fila, idsGeo)
    }

    const poblacionPorId = new Map([
      ['06658|2023', 200000],
      ['06658|2024', 250000],
      ['02007|2024', 200000],
    ])
    const series = crearSeriesDelitos()
    const anuales = {}

    for (const anio of [2023, 2024]) {
      const departamentos = materializarAnio(acumulador, anio, {
        actualizado: '2026-01-01T00:00:00.000Z',
        poblacionPorId,
      })
      const provincias = materializarProvincias(departamentos, poblacionPorId)
      anuales[anio] = { departamentos, provincias }
      incorporarAnioEnSeries(series, departamentos, provincias)
    }

    const meta = {
      fuente: 'SNIC - Ministerio de Seguridad',
      licencia: 'CC-BY-4.0',
      actualizado: '2026-01-01T00:00:00.000Z',
    }
    const serieDepto = serializarSerieUnidad(
      '06658',
      series.departamentos.get('06658'),
      meta,
    )
    const serieProvincia = serializarSerieUnidad(
      '06',
      series.provincias.get('06'),
      meta,
    )
    const serieCaba = serializarSerieUnidad(
      '02007',
      series.departamentos.get('02007'),
      meta,
    )

    expect(serieDepto.serie.map(punto => punto.anio)).toEqual([2023, 2024])
    expect(serieCaba.serie.map(punto => punto.anio)).toEqual([2024])
    expect(serieProvincia.serie[0].poblacionAnio).toBeUndefined()

    for (const punto of serieDepto.serie) {
      const unidad = anuales[punto.anio].departamentos.departamentos.find(
        item => item.id === '06658',
      )
      expect(punto.total).toEqual(unidad.total)
      expect(punto.tipos).toEqual(unidad.tipos)
      expect(punto.poblacionAnio).toBe(punto.anio)
    }

    for (const punto of serieProvincia.serie) {
      const unidad = anuales[punto.anio].provincias.provincias.find(
        item => item.id === '06',
      )
      expect(punto.total).toEqual(unidad.total)
      expect(punto.tipos).toEqual(unidad.tipos)
    }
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

describe('esDepartamentoSinDeterminar', () => {
  it('detects SNIC XX999 codes', () => {
    expect(esDepartamentoSinDeterminar('66999')).toBe(true)
    expect(esDepartamentoSinDeterminar('02999')).toBe(true)
    expect(esDepartamentoSinDeterminar('66028')).toBe(false)
    expect(esDepartamentoSinDeterminar('2699926')).toBe(false)
  })
})

describe('provinciaIdValidaDesdeDepartamento', () => {
  it('accepts valid province prefixes and rejects unknown ones', () => {
    expect(provinciaIdValidaDesdeDepartamento('42001')).toBe('42')
    expect(provinciaIdValidaDesdeDepartamento('2699926')).toBe('26')
    expect(provinciaIdValidaDesdeDepartamento('02999')).toBe('02')
    expect(provinciaIdValidaDesdeDepartamento('99999')).toBe(null)
    expect(provinciaIdValidaDesdeDepartamento('NA')).toBe(null)
  })
})
