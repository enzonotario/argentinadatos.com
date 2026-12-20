import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { CAMPOS_NUMERICOS } from '@/censo/2022/poblacion/catalogo.js'
import { verificarConsistenciaPoblacion } from '@/censo/2022/poblacion/normalizacion/construirPoblacion.js'
import { parsearHojaDensidad } from '@/censo/2022/poblacion/parseo/parsearCuadroDensidad.js'
import { parsearHojaEdad } from '@/censo/2022/poblacion/parseo/parsearCuadroEdad.js'
import { parsearHojaPoblacion } from '@/censo/2022/poblacion/parseo/parsearCuadroPoblacion.js'
import { parsearHojaSexo } from '@/censo/2022/poblacion/parseo/parsearCuadroSexo.js'
import { parsearHojaViviendas } from '@/censo/2022/poblacion/parseo/parsearCuadroViviendas.js'
import { nombreDepartamentoDesdeTitulo } from '@/censo/2022/poblacion/parseo/valores.js'

const HOJA_POBLACION = [
  ['Censo Nacional de Población, Hogares y Viviendas 2022'],
  [
    'Cuadro 1.2. Provincia de Buenos Aires. Total de población, variación absoluta y variación relativa, por partido. Años 2010 y 2022',
  ],
  ['Código', 'Partido', 'Población'],
  ['', '', 2010, 2022],
  ['', 'Total', 100, 120],
  ['06', '24 Partidos del Gran Buenos Aires', 40, 50],
  ['06218', 'Chascomús', 42, 43],
  ['06466', 'Lezama', '///', 7],
]

const HOJA_DENSIDAD = [
  ['Censo Nacional de Población, Hogares y Viviendas 2022'],
  [
    'Cuadro 2.2. Provincia de Buenos Aires. Total de población y densidad, por superficie, según partido. Año 2022',
  ],
  ['Código', 'Partido', 'Superficie en km2', 'Año'],
  ['', '', '', 2022],
  ['', '', '', 'Población total', 'Densidad hab/km2'],
  ['06', 'Total', 10, 120, 12],
  [6218, 'Chascomús', 4, 43, 10.75],
  [6466, 'Lezama', 2, 7, '///'],
]

const HOJA_SEXO = [
  ['Censo Nacional de Población, Hogares y Viviendas 2022'],
  [
    'Cuadro 3.2.1. Provincia de Buenos Aires, partido José C. Paz. Total de población, población en viviendas particulares, población en viviendas colectivas y población en situación de calle, por sexo registrado al nacer. Año 2022',
  ],
  ['Sexo registrado al nacer', 'Total de población'],
  ['Total', 120],
  ['Mujer/Femenino', 62],
  ['Varón/Masculino', 58],
]

const HOJA_EDAD = [
  ['Censo Nacional de Población, Hogares y Viviendas 2022'],
  [
    'Cuadro 5.1.4. Ciudad Autónoma de Buenos Aires, Comuna 4. Total de población, población en viviendas particulares y población en viviendas colectivas, por edad. Año 2022',
  ],
  ['Edad', 'Total de población'],
  ['Total', 100],
  ['0-4', 10],
  ['0', 2],
  ['5-9', 10],
  ['10-14', 10],
  ['15-19', 20],
  ['60-64', 20],
  ['65-69', 15],
  ['100 y más', 15],
]

const HOJA_VIVIENDAS = [
  ['Censo Nacional de Población, Hogares y Viviendas 2022'],
  [
    'Cuadro 1.23. Provincia de Tierra del Fuego. Total de viviendas, según departamento. Año 2022',
  ],
  ['Código', 'Departamento', 'Total de viviendas'],
  [94, 'Tierra del Fuego, Antártida e Islas del Atlántico Sur', 10],
  [94028, 'Antártida Argentina', 3],
  [94021, 'Islas del Atlántico Sur', '-'],
]

describe('parseo de cuadros de población Censo 2022', () => {
  it('reads 2010 and 2022 population and skips GBA aggregates', () => {
    const parseada = parsearHojaPoblacion(HOJA_POBLACION)
    expect(parseada.jurisdiccion.poblacion).toBe(120)
    expect(parseada.jurisdiccion.poblacion2010).toBe(100)
    expect(parseada.departamentos).toEqual([
      {
        id: '06218',
        nombre: 'Chascomús',
        poblacion2010: 42,
        poblacion: 43,
      },
      {
        id: '06466',
        nombre: 'Lezama',
        poblacion2010: null,
        poblacion: 7,
      },
    ])
  })

  it('reads published surface and 2022 density without using the title row', () => {
    const parseada = parsearHojaDensidad(HOJA_DENSIDAD)
    expect(parseada.jurisdiccion).toMatchObject({
      superficieKm2: 10,
      poblacion: 120,
      densidad: 12,
    })
    expect(parseada.departamentos[0]).toMatchObject({
      id: '06218',
      densidad: 10.75,
    })
    expect(parseada.departamentos[1].densidad).toBeNull()
  })

  it('reads sex totals and department names with abbreviated initials', () => {
    expect(nombreDepartamentoDesdeTitulo(HOJA_SEXO[1][0])).toBe('José C. Paz')
    expect(parsearHojaSexo(HOJA_SEXO)).toMatchObject({
      poblacion: 120,
      mujeres: 62,
      varones: 58,
    })
    expect(
      nombreDepartamentoDesdeTitulo(
        'Cuadro 5.1.4. Ciudad Autónoma de Buenos Aires, Comuna 4. Total de población, población en viviendas particulares y población en viviendas colectivas, por edad. Año 2022',
      ),
    ).toBe('Comuna 4')
  })

  it('sums quinquennial age groups and treats INDEC dashes as zero', () => {
    expect(parsearHojaEdad(HOJA_EDAD)).toMatchObject({
      total: 100,
      poblacion0a14: 30,
      poblacion15a64: 40,
      poblacion65ymas: 30,
    })
    expect(
      parsearHojaEdad([
        ['Edad', 'Total de población'],
        ['Total', 3],
        ['0-4', '-'],
        ['15-19', 3],
        ['65-69', '-'],
      ]),
    ).toMatchObject({
      poblacion0a14: 0,
      poblacion15a64: 3,
      poblacion65ymas: 0,
    })
  })

  it('reads housing totals and treats a dash as zero dwellings', () => {
    const parseada = parsearHojaViviendas(HOJA_VIVIENDAS)
    expect(parseada.jurisdiccion.viviendas).toBe(10)
    expect(parseada.departamentos).toEqual([
      { id: '94028', nombre: 'Antártida Argentina', viviendas: 3 },
      { id: '94021', nombre: 'Islas del Atlántico Sur', viviendas: 0 },
    ])
  })
})

describe('datos publicados de población Censo 2022', () => {
  it('matches province and national totals and the department contract', async () => {
    const pais = JSON.parse(
      await readFile('datos/v1/censo/2022/poblacion/index.json', 'utf8'),
    )
    const departamentos = JSON.parse(
      await readFile(
        'datos/v1/censo/2022/poblacion/departamentos/index.json',
        'utf8',
      ),
    )
    const geo = JSON.parse(
      await readFile('datos/v1/geo/departamentos/indice/index.json', 'utf8'),
    )
    const geoIds = new Set(geo.departamentos.map(item => item.id))

    expect(pais.fuente).toContain('Censo Nacional de Población')
    expect(pais.metodologia).toContain('situación de calle')
    expect(pais.metodologia).toContain('Lezama')
    expect(pais.pais.poblacion).toBe(45892285)
    expect(pais.pais.poblacion2010).toBe(40117096)
    expect(pais.pais.varones + pais.pais.mujeres).toBe(pais.pais.poblacion)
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
      poblacion: 81,
      densidad: null,
    })
    expect(
      departamentos.departamentos
        .filter(item => item.poblacion2010 == null)
        .map(item => item.id),
    ).toEqual(['06218', '06466', '94008', '94011'])
    expect(
      departamentos.departamentos.every(item =>
        CAMPOS_NUMERICOS.every(
          campo => item[campo] == null || typeof item[campo] === 'number',
        ),
      ),
    ).toBe(true)
    expect(verificarConsistenciaPoblacion(pais, departamentos).pais).toBe(
      pais.pais.poblacion,
    )
  })
})
