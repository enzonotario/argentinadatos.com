import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { INDICADOR_IDS } from '@/censo/2022/hogares/catalogo.js'
import {
  combinarJurisdiccion,
  construirServiciosPublicos,
  verificarConsistenciaServicios,
} from '@/censo/2022/hogares/normalizacion/construirServicios.js'
import { nombreDepartamentoDesdeTitulo } from '@/censo/2022/hogares/parseo/hojas.js'
import { parsearHojaAgua } from '@/censo/2022/hogares/parseo/parsearCuadroAgua.js'
import { parsearHojaCloacas } from '@/censo/2022/hogares/parseo/parsearCuadroCloacas.js'
import { parsearHojaGas } from '@/censo/2022/hogares/parseo/parsearCuadroGas.js'
import { parsearHojaInternet } from '@/censo/2022/hogares/parseo/parsearCuadroInternet.js'

const HOJA_AGUA = [
  ['Censo Nacional de Población, Hogares y Viviendas 2022'],
  [
    'Cuadro 2.2.1. Provincia de Buenos Aires, Partido Adolfo Alsina. Total de hogares, por provisión del agua, según procedencia del agua. Año 2022',
  ],
  ['Procedencia del agua', 'Total de hogares(¹)', 'Provisión del agua'],
  ['', '', 'Por cañería dentro de la vivienda'],
  ['Total', 100, 90],
  ['Red pública (agua corriente)', 80, 75],
]

const HOJA_CLOACAS = [
  ['Censo Nacional de Población, Hogares y Viviendas 2022'],
  [
    'Cuadro 3.1.1. Ciudad Autónoma de Buenos Aires, Comuna 1. Total de hogares, por ubicación del baño o letrina, según desagüe y descarga de agua del inodoro. Año 2022',
  ],
  ['Desagüe y descarga de agua del inodoro', '', 'Total de hogares(¹)'],
  ['', '', ''],
  ['Total', '', 100],
  ['A red pública (cloaca)', 'Total', 60],
]

const HOJA_GAS = [
  ['Censo Nacional de Población, Hogares y Viviendas 2022'],
  [
    'Cuadro 4.1. Ciudad Autónoma de Buenos Aires. Total de hogares, por combustible utilizado principalmente para cocinar, según comuna. Año 2022',
  ],
  [
    'Código',
    'Comuna',
    'Total de hogares(¹)',
    'Combustible utilizado principalmente para cocinar',
  ],
  ['', '', '', 'Electricidad', 'Gas de red'],
  ['02', 'Ciudad Autónoma de Buenos Aires', 100, 10, 70],
  ['02007', 'Comuna 1', 100, 10, 70],
]

const HOJA_INTERNET = [
  ['Censo Nacional de Población, Hogares y Viviendas 2022'],
  [
    'Cuadro 7.1.1. Ciudad Autónoma de Buenos Aires, Comuna 1. Total de hogares, por tenencia de internet en la vivienda, según tenencia de celular con internet. Año 2022',
  ],
  [
    'Tenencia de celular con internet',
    'Total de hogares(¹)',
    'Tiene internet en la vivienda',
    '',
    '',
    'No tiene internet en la vivienda',
  ],
  [
    '',
    '',
    'Total',
    'Tiene computadora, tablet, etcétera',
    'No tiene computadora, tablet, etcétera',
    'Total',
    'Tiene computadora, tablet, etcétera',
    'No tiene computadora, tablet, etcétera',
  ],
  ['Total', 100, 80, 50, 30, 20, 5, 15],
]

describe('parseo de cuadros de hogares Censo 2022', () => {
  it('reads agua de red, cloacas, gas, internet and computadora', () => {
    expect(parsearHojaAgua(HOJA_AGUA).indicadores['agua-red']).toBe(80)
    expect(parsearHojaCloacas(HOJA_CLOACAS).indicadores.cloacas).toBe(60)
    expect(parsearHojaGas(HOJA_GAS).departamentos[0]).toMatchObject({
      codigo: '02007',
      total: 100,
      indicadores: { 'gas-red': 70 },
    })
    expect(parsearHojaInternet(HOJA_INTERNET).indicadores).toEqual({
      internet: 80,
      computadora: 55,
    })
  })

  it('extracts department names from household titles', () => {
    expect(
      nombreDepartamentoDesdeTitulo(
        'Cuadro 2.2.1. Provincia de Buenos Aires, Partido Adolfo Alsina. Total de hogares, por provisión del agua. Año 2022',
      ),
    ).toBe('Adolfo Alsina')
    expect(
      nombreDepartamentoDesdeTitulo(
        'Cuadro 3.1.1. Ciudad Autónoma de Buenos Aires, Comuna 1. Total de hogares, por desagüe. Año 2022',
      ),
    ).toBe('Comuna 1')
    expect(
      nombreDepartamentoDesdeTitulo(
        'Cuadro 2.1.2. Ciudad Autónoma de Buenos Aires Comuna 2. Total de hogares, por provisión del agua. Año 2022',
      ),
    ).toBe('Comuna 2')
  })
})

describe('construcción de servicios de hogares', () => {
  it('joins department cuadros and checks province sums', () => {
    const combinada = combinarJurisdiccion({
      agua: {
        jurisdiccion: { total: 100, indicadores: { 'agua-red': 80 } },
        departamentos: [
          {
            departamento: 'Comuna 1',
            total: 100,
            indicadores: { 'agua-red': 80 },
          },
        ],
      },
      cloacas: {
        jurisdiccion: { total: 100, indicadores: { cloacas: 60 } },
        departamentos: [
          {
            departamento: 'Comuna 1',
            total: 100,
            indicadores: { cloacas: 60 },
          },
        ],
      },
      gas: parsearHojaGas(HOJA_GAS),
      internet: {
        jurisdiccion: {
          total: 100,
          indicadores: { internet: 80, computadora: 55 },
        },
        departamentos: [
          {
            departamento: 'Comuna 1',
            total: 100,
            indicadores: { internet: 80, computadora: 55 },
          },
        ],
      },
    })

    const publicado = construirServiciosPublicos({
      nacional: combinada.jurisdiccion,
      jurisdicciones: [{ id: '02', ...combinada }],
      departamentosGeo: [
        {
          id: '02007',
          nombre: 'Comuna 1',
          provinciaId: '02',
          provinciaNombre: 'Ciudad Autónoma de Buenos Aires',
        },
      ],
    })

    expect(publicado.departamentos.departamentos[0].id).toBe('02007')
    expect(publicado.pais.indicadores.map(item => item.id)).toEqual(
      INDICADOR_IDS,
    )
    expect(
      verificarConsistenciaServicios(publicado.pais, publicado.departamentos)
        .pais,
    ).toBe(100)
  })
})

describe('published Censo 2022 household services JSON', () => {
  it('matches the public contract and geo department ids', async () => {
    const pais = JSON.parse(
      await readFile(
        'datos/v1/censo/2022/hogares/servicios/index.json',
        'utf8',
      ),
    )
    const departamentos = JSON.parse(
      await readFile(
        'datos/v1/censo/2022/hogares/servicios/departamentos/index.json',
        'utf8',
      ),
    )
    const geo = JSON.parse(
      await readFile('datos/v1/geo/departamentos/indice/index.json', 'utf8'),
    )
    const geoIds = new Set(geo.departamentos.map(item => item.id))

    expect(pais.fuente).toBeTruthy()
    expect(pais.base).toContain('Hogares en viviendas particulares')
    expect(pais.indicadores.map(item => item.id)).toEqual(INDICADOR_IDS)
    expect(pais.provincias).toHaveLength(24)
    expect(departamentos.departamentos).toHaveLength(527)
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
    expect(verificarConsistenciaServicios(pais, departamentos).pais).toBe(
      pais.pais.total,
    )
    expect(pais.pais.indicadores['agua-red']).toBe(13548033)
    expect(pais.pais.indicadores.cloacas).toBe(9759115)
    expect(pais.pais.indicadores['gas-red']).toBe(8390191)
    expect(pais.pais.indicadores.internet).toBe(12185954)
    expect(pais.pais.indicadores.computadora).toBe(9105577)
  })
})
