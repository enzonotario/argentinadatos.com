import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx'
import {
  CATEGORIA_IDS,
  CATEGORIA_NIVEL_IDS,
} from '@/censo/2022/educacion/catalogo.js'
import { combinarHojaEducacion } from '@/censo/2022/educacion/normalizacion/combinarEducacion.js'
import {
  construirEducacionPublica,
  verificarConsistenciaEducacion,
} from '@/censo/2022/educacion/normalizacion/construirEducacion.js'
import {
  parsearHojaAsistencia,
  parsearLibroAsistencia,
} from '@/censo/2022/educacion/parseo/parsearCuadroAsistencia.js'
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

function valoresNivel(overrides = {}) {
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

function valoresBase(overrides = {}) {
  return {
    'nunca-asistio': 20,
    ...valoresNivel(),
    asiste: 30,
    ...overrides,
  }
}

function sumaNivel(valores) {
  return CATEGORIA_NIVEL_IDS.reduce((acc, id) => acc + valores[id], 0)
}

function suma(valores) {
  return CATEGORIA_IDS.reduce((acc, id) => acc + valores[id], 0)
}

function hojaAsistencia({
  titulo,
  total,
  asiste,
  asistio,
  nunca,
  menores = { total: 10, asiste: 6, asistio: 1, nunca: 3 },
}) {
  return [
    ['Censo Nacional de Población, Hogares y Viviendas 2022'],
    [titulo],
    [
      'Sexo registrado al nacer y edad',
      '',
      'Población en viviendas particulares',
      'Condición de asistencia escolar',
    ],
    [
      '',
      '',
      '',
      'Población que asiste',
      'Población que no asiste pero asistió',
      'Población que nunca asistió',
    ],
    ['Total', 'Total', total, asiste, asistio, nunca],
    ['', '0-4', menores.total, menores.asiste, menores.asistio, menores.nunca],
    ['', '0', 4, 1, 0, 3],
    ['Mujer/Femenino', 'Total', total, asiste, asistio, nunca],
    ['', '0-4', menores.total, menores.asiste, menores.asistio, menores.nunca],
  ]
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
    expect(
      nombreDepartamentoDesdeTitulo(
        'Cuadro 1.1.1. Ciudad Autónoma de Buenos Aires, Comuna 1 . Población en viviendas particulares por condición de asistencia escolar.',
      ),
    ).toBe('Comuna 1')
    expect(
      nombreDepartamentoDesdeTitulo(
        'Cuadro 1.2.1. Provincia de Buenos Aires, partido Adolfo Alsina . Población en viviendas particulares por condición de asistencia escolar.',
      ),
    ).toBe('Adolfo Alsina')
  })
})

describe('parsearHojaEducacion', () => {
  it('reads the Total row and keeps INDEC category order', () => {
    const valores = valoresNivel()
    const parseada = parsearHojaEducacion(
      hojaEducacion({
        titulo: 'Cuadro 3. Total del país.',
        asistio: sumaNivel(valores),
        valores,
      }),
    )

    expect(parseada.total).toBe(sumaNivel(valores))
    expect(parseada.categorias).toEqual(valores)
  })
})

describe('parsearLibroEducacion', () => {
  it('separates the jurisdiction sheet from department sheets', () => {
    const valoresProvincia = valoresNivel()
    const valoresDepto = valoresNivel({ 'sin-instruccion': 1, 'sin-dato': 16 })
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
          asistio: sumaNivel(valoresProvincia),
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
          asistio: sumaNivel(valoresDepto),
          valores: valoresDepto,
        }),
      ),
      'Cuadro 3.1.1',
    )

    const buffer = XLSX.write(libro, { type: 'buffer', bookType: 'xlsx' })
    const parseado = parsearLibroEducacion(buffer)

    expect(parseado.jurisdiccion.total).toBe(sumaNivel(valoresProvincia))
    expect(parseado.departamentos).toHaveLength(1)
    expect(parseado.departamentos[0].departamento).toBe('Comuna 1')
  })
})

describe('parsearHojaAsistencia', () => {
  it('subtracts ages 0-4 from the both-sexes total', () => {
    const parseada = parsearHojaAsistencia(
      hojaAsistencia({
        titulo: 'Cuadro 1. Total del país.',
        total: 110,
        asiste: 40,
        asistio: 50,
        nunca: 20,
      }),
    )

    expect(parseada.total).toBe(100)
    expect(parseada.asiste).toBe(34)
    expect(parseada.asistio).toBe(49)
    expect(parseada.nunca).toBe(17)
  })
})

describe('parsearLibroAsistencia', () => {
  it('separates the jurisdiction sheet from department sheets', () => {
    const libro = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(
      libro,
      XLSX.utils.aoa_to_sheet([['caratula']]),
      'Carátula',
    )
    XLSX.utils.book_append_sheet(
      libro,
      XLSX.utils.aoa_to_sheet(
        hojaAsistencia({
          titulo:
            'Cuadro 1.1. Ciudad Autónoma de Buenos Aires. Población en viviendas particulares.',
          total: 110,
          asiste: 40,
          asistio: 50,
          nunca: 20,
        }),
      ),
      'Cuadro 1.1',
    )
    XLSX.utils.book_append_sheet(
      libro,
      XLSX.utils.aoa_to_sheet(
        hojaAsistencia({
          titulo:
            'Cuadro 1.1.1. Ciudad Autónoma de Buenos Aires, Comuna 1 . Población en viviendas particulares.',
          total: 80,
          asiste: 30,
          asistio: 40,
          nunca: 10,
        }),
      ),
      'Cuadro 1.1.1',
    )

    const buffer = XLSX.write(libro, { type: 'buffer', bookType: 'xlsx' })
    const parseado = parsearLibroAsistencia(buffer)

    expect(parseado.jurisdiccion.nunca).toBe(17)
    expect(parseado.departamentos).toHaveLength(1)
    expect(parseado.departamentos[0].departamento).toBe('Comuna 1')
  })
})

describe('combinarHojaEducacion', () => {
  it('keeps currently attending people in asiste', () => {
    const nivel = valoresNivel()
    const combinada = combinarHojaEducacion(
      {
        titulo: 'Cuadro 1. Total del país.',
        total: sumaNivel(nivel) + 20 + 30,
        asiste: 30,
        asistio: sumaNivel(nivel),
        nunca: 20,
      },
      {
        titulo: 'Cuadro 3. Total del país.',
        total: sumaNivel(nivel),
        categorias: nivel,
      },
    )

    expect(combinada.categorias['nunca-asistio']).toBe(20)
    expect(combinada.categorias.asiste).toBe(30)
    expect(combinada.categorias['sin-instruccion']).toBe(1)
    expect(combinada.total).toBe(suma(combinada.categorias))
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
    expect(pais.poblacionBase).toBe(
      'Población en viviendas particulares de 5 años y más',
    )
    expect(pais.categorias[0].id).toBe('nunca-asistio')
    expect(pais.categorias.at(-2).id).toBe('asiste')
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
