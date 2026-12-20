import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx'
import { CATEGORIA_IDS } from '@/censo/2022/educacion/catalogo.js'
import {
  construirEducacionPublica,
  verificarConsistenciaEducacion,
} from '@/censo/2022/educacion/normalizacion/construirEducacion.js'
import {
  nombreDepartamentoDesdeTitulo,
  parsearEnteroCenso,
  parsearHojaEducacion,
  parsearLibroEducacion,
} from '@/censo/2022/educacion/parseo/parsearCuadroEducacion.js'

function hojaEducacion({ titulo, asistio, valores }) {
  const encabezadoNivel = [
    'Sexo registrado al nacer y edad',
    '',
    'Población en viviendas particulares de 5 años y más',
    'Población de 5 años y más que asistió a un establecimiento educativo',
    'Sin instrucción',
    'Primario',
    '',
    '',
    'EGB(1)',
    '',
    '',
    'Secundario',
    '',
    '',
    'Polimodal',
    '',
    '',
    'Terciario no universitario',
    '',
    '',
    'Universitario de grado',
    '',
    '',
    'Posgrado (especialización, maestría o doctorado)',
    '',
    '',
    'Ignorado',
  ]
  const encabezadoCompletitud = [
    '',
    '',
    '',
    '',
    '',
    'Total',
    'Incompleto',
    'Completo',
    'Total',
    'Incompleto',
    'Completo',
    'Total',
    'Incompleto',
    'Completo',
    'Total',
    'Incompleto',
    'Completo',
    'Total',
    'Incompleto',
    'Completo',
    'Total',
    'Incompleto',
    'Completo',
    'Total',
    'Incompleto',
    'Completo',
    '',
  ]
  const total = [
    'Total',
    '',
    asistio + 10,
    asistio,
    valores['sin-instruccion'],
    valores['primario-incompleto'] + valores['primario-completo'],
    valores['primario-incompleto'],
    valores['primario-completo'],
    valores['egb-incompleto'] + valores['egb-completo'],
    valores['egb-incompleto'],
    valores['egb-completo'],
    valores['secundario-incompleto'] + valores['secundario-completo'],
    valores['secundario-incompleto'],
    valores['secundario-completo'],
    valores['polimodal-incompleto'] + valores['polimodal-completo'],
    valores['polimodal-incompleto'],
    valores['polimodal-completo'],
    valores['terciario-incompleto'] + valores['terciario-completo'],
    valores['terciario-incompleto'],
    valores['terciario-completo'],
    valores['universitario-incompleto'] + valores['universitario-completo'],
    valores['universitario-incompleto'],
    valores['universitario-completo'],
    valores['posgrado-incompleto'] + valores['posgrado-completo'],
    valores['posgrado-incompleto'],
    valores['posgrado-completo'],
    valores['sin-dato'] || '-',
  ]

  return [
    ['Censo Nacional de Población, Hogares y Viviendas 2022'],
    [titulo],
    [
      'Sexo registrado al nacer y edad',
      '',
      'Población en viviendas particulares de 5 años y más',
      'Población de 5 años y más que asistió a un establecimiento educativo',
      'Máximo nivel educativo',
    ],
    encabezadoNivel,
    encabezadoCompletitud,
    total,
  ]
}

function valoresBase(overrides = {}) {
  return {
    'sin-instruccion': 1,
    'primario-incompleto': 2,
    'primario-completo': 3,
    'egb-incompleto': 4,
    'egb-completo': 5,
    'secundario-incompleto': 6,
    'secundario-completo': 7,
    'polimodal-incompleto': 8,
    'polimodal-completo': 9,
    'terciario-incompleto': 10,
    'terciario-completo': 11,
    'universitario-incompleto': 12,
    'universitario-completo': 13,
    'posgrado-incompleto': 14,
    'posgrado-completo': 15,
    'sin-dato': 16,
    ...overrides,
  }
}

function suma(valores) {
  return CATEGORIA_IDS.reduce((acc, id) => acc + valores[id], 0)
}

describe('parsearEnteroCenso', () => {
  it('treats INDEC empty signs as zero', () => {
    expect(parsearEnteroCenso('-')).toBe(0)
    expect(parsearEnteroCenso('///')).toBe(0)
    expect(parsearEnteroCenso('1.234')).toBe(1234)
    expect(parsearEnteroCenso(42)).toBe(42)
  })
})

describe('nombreDepartamentoDesdeTitulo', () => {
  it('reads partido, departamento and comuna names', () => {
    expect(
      nombreDepartamentoDesdeTitulo(
        'Cuadro 3.2.1. Provincia de Buenos Aires, partido Adolfo Alsina. Población...',
      ),
    ).toBe('Adolfo Alsina')
    expect(
      nombreDepartamentoDesdeTitulo(
        'Cuadro 3.1.1. Ciudad Autónoma de Buenos Aires, Comuna 1. Población...',
      ),
    ).toBe('Comuna 1')
    expect(
      nombreDepartamentoDesdeTitulo(
        'Cuadro 3.23.1. Provincia de Tierra del Fuego, Antártida e Islas del Atlántico Sur, departamento Río Grande. Población...',
      ),
    ).toBe('Río Grande')
    expect(
      nombreDepartamentoDesdeTitulo(
        'Cuadro 3.2.61. Provincia de Buenos Aires, partido José C. Paz. Población en viviendas particulares.',
      ),
    ).toBe('José C. Paz')
  })
})

describe('parsearHojaEducacion', () => {
  it('reads the Total row and keeps INDEC category order', () => {
    const valores = valoresBase()
    const parseada = parsearHojaEducacion(
      hojaEducacion({
        titulo: 'Cuadro 3. Total del país.',
        asistio: suma(valores),
        valores,
      }),
    )

    expect(parseada.total).toBe(suma(valores))
    expect(parseada.categorias).toEqual(valores)
  })
})

describe('parsearLibroEducacion', () => {
  it('separates the jurisdiction sheet from department sheets', () => {
    const valoresProvincia = valoresBase()
    const valoresDepto = valoresBase({ 'sin-instruccion': 1, 'sin-dato': 16 })
    const libro = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(
      libro,
      XLSX.utils.aoa_to_sheet([['caratula']]),
      'Carátula',
    )
    XLSX.utils.book_append_sheet(
      libro,
      XLSX.utils.aoa_to_sheet(
        hojaEducacion({
          titulo:
            'Cuadro 3.1. Ciudad Autónoma de Buenos Aires. Población en viviendas particulares.',
          asistio: suma(valoresProvincia),
          valores: valoresProvincia,
        }),
      ),
      'Cuadro 3.1',
    )
    XLSX.utils.book_append_sheet(
      libro,
      XLSX.utils.aoa_to_sheet(
        hojaEducacion({
          titulo:
            'Cuadro 3.1.1. Ciudad Autónoma de Buenos Aires, Comuna 1. Población en viviendas particulares.',
          asistio: suma(valoresDepto),
          valores: valoresDepto,
        }),
      ),
      'Cuadro 3.1.1',
    )

    const buffer = XLSX.write(libro, { type: 'buffer', bookType: 'xlsx' })
    const parseado = parsearLibroEducacion(buffer)

    expect(parseado.jurisdiccion.total).toBe(suma(valoresProvincia))
    expect(parseado.departamentos).toHaveLength(1)
    expect(parseado.departamentos[0].departamento).toBe('Comuna 1')
  })
})

describe('construirEducacionPublica', () => {
  it('maps CABA comunas to geo ids and checks province sums', () => {
    const valores = valoresBase()
    const total = suma(valores)
    const publicado = construirEducacionPublica({
      nacional: {
        jurisdiccion: { total, categorias: valores },
      },
      jurisdicciones: [
        {
          id: '02',
          parseada: {
            jurisdiccion: { total, categorias: valores },
            departamentos: [
              {
                departamento: 'Comuna 1',
                total,
                categorias: valores,
              },
            ],
          },
        },
      ],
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
    expect(publicado.pais.provincias[0].id).toBe('02')
    expect(
      verificarConsistenciaEducacion(publicado.pais, publicado.departamentos)
        .pais,
    ).toBe(total)
  })
})

describe('published Censo 2022 education JSON', () => {
  it('matches the public contract and geo department ids', async () => {
    const pais = JSON.parse(
      await readFile('datos/v1/censo/2022/educacion/index.json', 'utf8'),
    )
    const departamentos = JSON.parse(
      await readFile(
        'datos/v1/censo/2022/educacion/departamentos/index.json',
        'utf8',
      ),
    )
    const geo = JSON.parse(
      await readFile('datos/v1/geo/departamentos/indice/index.json', 'utf8'),
    )
    const geoIds = new Set(geo.departamentos.map(item => item.id))

    expect(pais.fuente).toBeTruthy()
    expect(pais.poblacionBase).toContain('5 años y más')
    expect(pais.categorias.at(-1).id).toBe('sin-dato')
    expect(pais.provincias).toHaveLength(24)
    expect(pais.provincias[0].id).toBe('02')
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
    expect(verificarConsistenciaEducacion(pais, departamentos).pais).toBe(
      pais.pais.total,
    )
  })
})
