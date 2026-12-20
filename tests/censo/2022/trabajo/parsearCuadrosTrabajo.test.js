import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { verificarConsistenciaTrabajo } from '@/censo/2022/trabajo/normalizacion/construirTrabajo.js'
import { JURISDICCIONES } from '@/censo/2022/trabajo/catalogo.js'
import {
  parsearHojaActividad,
  parsearHojaActividadNacional,
} from '@/censo/2022/trabajo/parseo/parsearCuadroActividad.js'
import {
  parsearHojaPrevision,
  parsearHojaPrevisionNacional,
} from '@/censo/2022/trabajo/parseo/parsearCuadroPrevision.js'
import {
  parsearHojaSalud,
  parsearHojaSaludNacional,
} from '@/censo/2022/trabajo/parseo/parsearCuadroSalud.js'

const NOMBRES_PROVINCIA = {
  '02': 'Ciudad Autónoma de Buenos Aires',
  '06': 'Buenos Aires',
  10: 'Catamarca',
  14: 'Córdoba',
  18: 'Corrientes',
  22: 'Chaco',
  26: 'Chubut',
  30: 'Entre Ríos',
  34: 'Formosa',
  38: 'Jujuy',
  42: 'La Pampa',
  46: 'La Rioja',
  50: 'Mendoza',
  54: 'Misiones',
  58: 'Neuquén',
  62: 'Río Negro',
  66: 'Salta',
  70: 'San Juan',
  74: 'San Luis',
  78: 'Santa Cruz',
  82: 'Santa Fe',
  86: 'Santiago del Estero',
  90: 'Tucumán',
  94: 'Tierra del Fuego, Antártida e Islas del Atlántico Sur',
}

function filasProvincias(crearFila) {
  return JURISDICCIONES.map(item =>
    crearFila(
      item.id,
      NOMBRES_PROVINCIA[item.id] || NOMBRES_PROVINCIA[Number(item.id)],
    ),
  )
}

const HOJA_ACTIVIDAD = [
  ['Censo Nacional de Población, Hogares y Viviendas 2022'],
  [
    'Cuadro 1.1. Ciudad Autónoma de Buenos Aires. Población de 14 años y más en viviendas particulares, por condición de actividad económica, según comuna. Año 2022',
  ],
  [
    'Código',
    'Comuna',
    'Población de 14 años y más en viviendas particulares',
    'Condición de actividad económica',
  ],
  [
    '',
    '',
    '',
    'Población económicamente activa',
    '',
    '',
    'Población no económicamente activa',
  ],
  ['', '', '', 'Total', 'Ocupada', 'Desocupada'],
  ['02', 'Ciudad Autónoma de Buenos Aires', 100, 70, 60, 10, 30],
  ['02007', 'Comuna 1', 40, 28, 24, 4, 12],
  ['02014', 'Comuna 2', 60, 42, 36, 6, 18],
]

const HOJA_ACTIVIDAD_NACIONAL = [
  ['Censo Nacional de Población, Hogares y Viviendas 2022'],
  [
    'Cuadro 1. Total del país. Población de 14 años y más en viviendas particulares, por condición de actividad económica, según jurisdicción. Año 2022',
  ],
  [
    'Código',
    'Jurisdicción',
    'Población de 14 años y más en viviendas particulares',
    'Condición de actividad económica',
  ],
  [
    '',
    '',
    '',
    'Población económicamente activa',
    '',
    '',
    'Población no económicamente activa',
  ],
  ['', '', '', 'Total', 'Ocupada', 'Desocupada'],
  ['Total del país', '', 240, 160, 140, 20, 80],
  ...filasProvincias((id, nombre) => [Number(id), nombre, 10, 7, 6, 1, 3]),
]

const HOJA_SALUD = [
  ['Censo Nacional de Población, Hogares y Viviendas 2022'],
  [
    'Cuadro 1.23. Provincia de Tierra del Fuego. Población total en viviendas particulares. Cobertura de salud según departamento. Año 2022',
  ],
  [
    'Código',
    'Departamento',
    'Población total(1)',
    'Tipo de cobertura de salud',
    null,
    'No tiene obra social, prepaga ni plan estatal',
  ],
  [
    null,
    null,
    null,
    'Obra social o prepaga (incluye PAMI)',
    'Programas o planes estatales de salud',
  ],
  [94, 'Tierra del Fuego', 50, 30, 5, 15],
  [94008, 'Río Grande', 20, 12, 2, 6],
  [94015, 'Ushuaia', 30, 18, 3, 9],
]

const HOJA_SALUD_NACIONAL = [
  ['Censo Nacional de Población, Hogares y Viviendas 2022'],
  [
    'Cuadro 1. Total del país. Población total en viviendas particulares. Cobertura de salud según jurisdicción. Año 2022',
  ],
  [
    'Código',
    'Jurisdicción',
    'Población total(1)',
    'Tipo de cobertura de salud',
    null,
    'No tiene obra social, prepaga ni plan estatal',
  ],
  [
    null,
    null,
    null,
    'Obra social o prepaga (incluye PAMI)',
    'Programas o planes estatales de salud',
  ],
  [null, 'Total', 80, 50, 10, 20],
  ...filasProvincias((id, nombre) => {
    if (id === '90') {
      return [90, 'Tucumán', 40, 24, 5, 11]
    }
    if (id === '94') {
      return [
        90,
        'Tierra del Fuego, Antártida e Islas del Atlántico Sur (2)',
        10,
        6,
        1,
        3,
      ]
    }
    return [id, nombre, 10, 6, 1, 3]
  }),
]

const HOJA_PREVISION = [
  ['Censo Nacional de Población, Hogares y Viviendas 2022'],
  [
    'Cuadro 3.1. Ciudad Autónoma de Buenos Aires. Población total en viviendas particulares. Población por percepción de jubilación o pensión según comuna. Año 2022',
  ],
  ['Código', 'Comuna', 'Población total (1)', 'Percibe jubilación o pensión'],
  [null, null, null, 'Sí', null, null, null, null, 'No'],
  [
    null,
    null,
    null,
    'Total',
    'Solo jubilación',
    'Solo pensión por fallecimiento',
    'Jubilación y pensión por fallecimiento',
    'Solo pensión de otro tipo',
  ],
  ['02', 'Ciudad Autónoma de Buenos Aires', 100, 20, 10, 3, 4, 3, 80],
  ['02007', 'Comuna 1', 40, 8, 4, 1, 2, 1, 32],
  ['02014', 'Comuna 2', 60, 12, 6, 2, 2, 2, 48],
]

describe('parseo de cuadros de trabajo Censo 2022', () => {
  it('reads activity counts by commune and skips the jurisdiction row', () => {
    const parseada = parsearHojaActividad(HOJA_ACTIVIDAD)
    expect(parseada.jurisdiccion.actividad).toEqual({
      base: 100,
      ocupados: 60,
      desocupados: 10,
      inactivos: 30,
    })
    expect(parseada.departamentos).toEqual([
      {
        id: '02007',
        nombre: 'Comuna 1',
        actividad: { base: 40, ocupados: 24, desocupados: 4, inactivos: 12 },
      },
      {
        id: '02014',
        nombre: 'Comuna 2',
        actividad: { base: 60, ocupados: 36, desocupados: 6, inactivos: 18 },
      },
    ])
  })

  it('reads the national activity table', () => {
    const parseada = parsearHojaActividadNacional(HOJA_ACTIVIDAD_NACIONAL)
    expect(parseada.pais.actividad.base).toBe(240)
    expect(parseada.provincias).toHaveLength(24)
    expect(parseada.provincias[0].id).toBe('02')
  })

  it('reads health coverage and the short Tierra del Fuego total label', () => {
    const parseada = parsearHojaSalud(HOJA_SALUD)
    expect(parseada.jurisdiccion.salud).toEqual({
      base: 50,
      obraSocialPrepaga: 30,
      programasEstatales: 5,
      sinCobertura: 15,
    })
    expect(parseada.departamentos.map(item => item.id)).toEqual([
      '94008',
      '94015',
    ])
  })

  it('identifies national health jurisdictions by name when codes 90 and 94 are swapped', () => {
    const parseada = parsearHojaSaludNacional(HOJA_SALUD_NACIONAL)
    expect(parseada.provincias.find(item => item.id === '90').salud.base).toBe(
      40,
    )
    expect(parseada.provincias.find(item => item.id === '94').salud.base).toBe(
      10,
    )
  })

  it('reads pension receipt totals without an ignored category', () => {
    const parseada = parsearHojaPrevision(HOJA_PREVISION)
    expect(parseada.jurisdiccion.prevision).toEqual({
      base: 100,
      perciben: 20,
      noPerciben: 80,
    })
    expect(parseada.departamentos[0].prevision.perciben).toBe(8)
  })

  it('reads the national pension table from a Total row', () => {
    const parseada = parsearHojaPrevisionNacional([
      ...HOJA_PREVISION.slice(0, 5),
      [null, 'Total', 100, 20, 10, 3, 4, 3, 80],
      ...filasProvincias((id, nombre) => [id, nombre, 10, 2, 1, 0, 1, 0, 8]),
    ])
    expect(parseada.pais.prevision.perciben).toBe(20)
    expect(parseada.provincias).toHaveLength(24)
  })
})

describe('datos publicados de trabajo Censo 2022', () => {
  it('matches province and national totals and the department contract', async () => {
    const pais = JSON.parse(
      await readFile('datos/v1/censo/2022/trabajo/index.json', 'utf8'),
    )
    const departamentos = JSON.parse(
      await readFile(
        'datos/v1/censo/2022/trabajo/departamentos/index.json',
        'utf8',
      ),
    )
    const geo = JSON.parse(
      await readFile('datos/v1/geo/departamentos/indice/index.json', 'utf8'),
    )
    const geoIds = new Set(geo.departamentos.map(item => item.id))

    expect(pais.fuente).toContain('Censo Nacional de Población')
    expect(pais.metodologia).toContain('14 años y más')
    expect(pais.metodologia).toContain('65 años y más')
    expect(pais.pais.actividad.ocupados + pais.pais.actividad.desocupados).toBe(
      pais.pais.actividad.base - pais.pais.actividad.inactivos,
    )
    expect(pais.provincias).toHaveLength(24)
    expect(departamentos.departamentos).toHaveLength(528)
    expect(
      departamentos.departamentos
        .filter(item => item.provincia.id === '02')
        .map(item => item.id),
    ).toEqual([
      '02007',
      '02014',
      '02021',
      '02028',
      '02035',
      '02042',
      '02049',
      '02056',
      '02063',
      '02070',
      '02077',
      '02084',
      '02091',
      '02098',
      '02105',
    ])
    expect(departamentos.departamentos.every(item => geoIds.has(item.id))).toBe(
      true,
    )
    expect(departamentos.departamentos.some(item => item.id === '94021')).toBe(
      false,
    )
    expect(
      departamentos.departamentos.find(item => item.id === '94028'),
    ).toMatchObject({
      actividad: {
        base: null,
        ocupados: null,
        desocupados: null,
        inactivos: null,
      },
      prevision: { base: null, perciben: null, noPerciben: null },
      salud: {
        base: null,
        obraSocialPrepaga: null,
        programasEstatales: null,
        sinCobertura: null,
      },
    })
    expect(verificarConsistenciaTrabajo(pais, departamentos).pais).toBe(
      pais.pais.actividad.base,
    )
  })
})
