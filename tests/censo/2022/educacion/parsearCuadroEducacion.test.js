import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx'
import {
  CATEGORIA_IDS,
  CATEGORIA_NIVEL_IDS,
} from '@/censo/2022/educacion/catalogo.js'
import {
  asignarNivelActual,
  combinarHojaEducacion,
  homologarCategoriasNivel,
} from '@/censo/2022/educacion/normalizacion/combinarEducacion.js'
import {
  construirEducacionPublica,
  verificarConsistenciaEducacion,
} from '@/censo/2022/educacion/normalizacion/construirEducacion.js'
import { esGrupoQuinquenal25Mas } from '@/censo/2022/educacion/parseo/edades.js'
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
import {
  parsearHojaNivelActual,
  parsearLibroNivelActual,
} from '@/censo/2022/educacion/parseo/parsearCuadroNivelActual.js'

function filaNivel({ etiquetaEdad, asistio, valores, sexo = '' }) {
  return [
    sexo,
    etiquetaEdad,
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
}

function hojaEducacion({
  titulo,
  asistio,
  valores,
  valores25 = valoresNivel({
    'sin-instruccion': 0,
    'primario-incompleto': 1,
    'primario-completo': 1,
    'egb-incompleto': 0,
    'egb-completo': 0,
    'secundario-incompleto': 1,
    'secundario-completo': 2,
    'polimodal-incompleto': 0,
    'polimodal-completo': 0,
    'terciario-incompleto': 1,
    'terciario-completo': 1,
    'universitario-incompleto': 1,
    'universitario-completo': 1,
    'posgrado-incompleto': 1,
    'posgrado-completo': 1,
    'sin-dato': 1,
  }),
}) {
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
    filaNivel({ etiquetaEdad: '', asistio, valores, sexo: 'Total' }),
    filaNivel({
      etiquetaEdad: '25-29',
      asistio: sumaNivel(valores25),
      valores: valores25,
    }),
    filaNivel({
      etiquetaEdad: '30-34',
      asistio: 0,
      valores: valoresNivel({
        'sin-instruccion': 0,
        'primario-incompleto': 0,
        'primario-completo': 0,
        'egb-incompleto': 0,
        'egb-completo': 0,
        'secundario-incompleto': 0,
        'secundario-completo': 0,
        'polimodal-incompleto': 0,
        'polimodal-completo': 0,
        'terciario-incompleto': 0,
        'terciario-completo': 0,
        'universitario-incompleto': 0,
        'universitario-completo': 0,
        'posgrado-incompleto': 0,
        'posgrado-completo': 0,
        'sin-dato': 0,
      }),
    }),
    filaNivel({
      etiquetaEdad: '',
      asistio,
      valores,
      sexo: 'Mujer/Femenino',
    }),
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

function valoresPublicados(overrides = {}) {
  return {
    'sin-instruccion': 21,
    'primario-incompleto': 8,
    'primario-completo': 8,
    'secundario-incompleto': 16,
    'secundario-completo': 16,
    'terciario-incompleto': 11,
    'terciario-completo': 11,
    'universitario-incompleto': 13,
    'universitario-completo': 13,
    'posgrado-incompleto': 14,
    'posgrado-completo': 15,
    'sin-dato': 16,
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
  mayores = { total: 40, asiste: 8, asistio: 28, nunca: 4 },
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
    [
      '',
      '25-29',
      mayores.total,
      mayores.asiste,
      mayores.asistio,
      mayores.nunca,
    ],
    ['', '30-34', 0, 0, 0, 0],
    ['Mujer/Femenino', 'Total', total, asiste, asistio, nunca],
    ['', '0-4', menores.total, menores.asiste, menores.asistio, menores.nunca],
  ]
}

function hojaNivelActual({
  titulo,
  total,
  asiste,
  niveles,
  menores = {
    total: 10,
    asiste: 6,
    niveles: {
      inicial: 6,
      primario: 0,
      secundario: 0,
      terciario: 0,
      universitario: 0,
      posgrado: 0,
    },
  },
  mayores = {
    total: 40,
    asiste: 8,
    niveles: {
      inicial: 0,
      primario: 1,
      secundario: 2,
      terciario: 2,
      universitario: 2,
      posgrado: 1,
    },
  },
}) {
  return [
    ['Censo Nacional de Población, Hogares y Viviendas 2022'],
    [titulo],
    [
      'Sexo registrado al nacer y edad',
      '',
      'Población en viviendas particulares',
      'Población que asiste a algún establecimiento educativo (1)',
      'Nivel educativo al que asiste',
    ],
    [
      '',
      '',
      '',
      '',
      'Jardín maternal, guardería, centro de cuidado, salas de 0 a 3',
      'Sala de 4 o 5 (jardín de infantes o preescolar)',
      'Primario',
      'Secundario',
      'Terciario no universitario',
      'Universitario de grado',
      'Posgrado (especialización, maestría o doctorado)',
    ],
    [
      'Total',
      '',
      total,
      asiste,
      Math.ceil(niveles.inicial / 2),
      Math.floor(niveles.inicial / 2),
      niveles.primario,
      niveles.secundario,
      niveles.terciario,
      niveles.universitario,
      niveles.posgrado,
    ],
    [
      '',
      '0-4',
      menores.total,
      menores.asiste,
      menores.niveles.inicial,
      0,
      menores.niveles.primario,
      menores.niveles.secundario,
      menores.niveles.terciario,
      menores.niveles.universitario,
      menores.niveles.posgrado,
    ],
    [
      '',
      '25-29',
      mayores.total,
      mayores.asiste,
      0,
      mayores.niveles.inicial,
      mayores.niveles.primario,
      mayores.niveles.secundario,
      mayores.niveles.terciario,
      mayores.niveles.universitario,
      mayores.niveles.posgrado,
    ],
    ['', '30-34', 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [
      'Mujer/Femenino',
      'Total',
      total,
      asiste,
      Math.ceil(niveles.inicial / 2),
      Math.floor(niveles.inicial / 2),
      niveles.primario,
      niveles.secundario,
      niveles.terciario,
      niveles.universitario,
      niveles.posgrado,
    ],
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

describe('esGrupoQuinquenal25Mas', () => {
  it('keeps five-year groups from 25 onwards', () => {
    expect(esGrupoQuinquenal25Mas('25-29')).toBe(true)
    expect(esGrupoQuinquenal25Mas('90 y más')).toBe(true)
    expect(esGrupoQuinquenal25Mas('20-24')).toBe(false)
    expect(esGrupoQuinquenal25Mas('25')).toBe(false)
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
    expect(
      nombreDepartamentoDesdeTitulo(
        'Cuadro 2.2.1. Provincia de Buenos Aires, partido Adolfo Alsina. Total de población en viviendas particulares y población en viviendas particulares que asiste a algún establecimiento educativo.',
      ),
    ).toBe('Adolfo Alsina')
    expect(
      nombreDepartamentoDesdeTitulo(
        'Cuadro 2.23.1. Provincia de Tierra del Fuego y Antártida e Islas del Atlántico Sur, departamento Río Grande. Total de población en viviendas particulares y población en viviendas particulares que asiste a algún establecimiento educativo.',
      ),
    ).toBe('Río Grande')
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
    expect(parseada.veinticincoMas.total).toBe(12)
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
    expect(parseada.veinticincoMas.total).toBe(40)
    expect(parseada.veinticincoMas.nunca).toBe(4)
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

describe('parsearHojaNivelActual', () => {
  it('subtracts ages 0-4 and groups initial rooms', () => {
    const parseada = parsearHojaNivelActual(
      hojaNivelActual({
        titulo: 'Cuadro 2. Total del país.',
        total: 110,
        asiste: 40,
        niveles: {
          inicial: 10,
          primario: 8,
          secundario: 8,
          terciario: 6,
          universitario: 6,
          posgrado: 2,
        },
      }),
    )

    expect(parseada.asiste).toBe(34)
    expect(parseada.niveles.inicial).toBe(4)
    expect(parseada.niveles.primario).toBe(8)
    expect(parseada.veinticincoMas.asiste).toBe(8)
    expect(parseada.veinticincoMas.niveles.universitario).toBe(2)
  })
})

describe('parsearLibroNivelActual', () => {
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
        hojaNivelActual({
          titulo:
            'Cuadro 2.1. Ciudad Autónoma de Buenos Aires. Población en viviendas particulares que asiste a algún establecimiento educativo.',
          total: 110,
          asiste: 40,
          niveles: {
            inicial: 10,
            primario: 8,
            secundario: 8,
            terciario: 6,
            universitario: 6,
            posgrado: 2,
          },
        }),
      ),
      'Cuadro 2.1',
    )
    XLSX.utils.book_append_sheet(
      libro,
      XLSX.utils.aoa_to_sheet(
        hojaNivelActual({
          titulo:
            'Cuadro 2.1.1. Ciudad Autónoma de Buenos Aires, Comuna 1. Total de población en viviendas particulares y población en viviendas particulares que asiste a algún establecimiento educativo.',
          total: 80,
          asiste: 30,
          niveles: {
            inicial: 8,
            primario: 6,
            secundario: 6,
            terciario: 4,
            universitario: 4,
            posgrado: 2,
          },
        }),
      ),
      'Cuadro 2.1.1',
    )

    const buffer = XLSX.write(libro, { type: 'buffer', bookType: 'xlsx' })
    const parseado = parsearLibroNivelActual(buffer)

    expect(parseado.jurisdiccion.asiste).toBe(34)
    expect(parseado.departamentos).toHaveLength(1)
    expect(parseado.departamentos[0].departamento).toBe('Comuna 1')
  })
})

describe('homologarCategoriasNivel', () => {
  it('merges EGB into primary and Polimodal into secondary', () => {
    const homologadas = homologarCategoriasNivel(valoresNivel())
    expect(homologadas['primario-incompleto']).toBe(6)
    expect(homologadas['primario-completo']).toBe(8)
    expect(homologadas['secundario-incompleto']).toBe(14)
    expect(homologadas['secundario-completo']).toBe(16)
    expect(homologadas['egb-incompleto']).toBeUndefined()
  })
})

describe('asignarNivelActual', () => {
  it('maps currently attended levels to incomplete categories', () => {
    expect(
      asignarNivelActual({
        inicial: 3,
        primario: 4,
        secundario: 5,
        terciario: 6,
        universitario: 7,
        posgrado: 8,
      }),
    ).toEqual({
      'sin-instruccion': 3,
      'primario-incompleto': 4,
      'secundario-incompleto': 5,
      'terciario-incompleto': 6,
      'universitario-incompleto': 7,
      'posgrado-incompleto': 8,
    })
  })
})

describe('combinarHojaEducacion', () => {
  it('redistributes attending people and merges never-attended into sin-instruccion', () => {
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
        asiste: 30,
        niveles: {
          inicial: 4,
          primario: 6,
          secundario: 8,
          terciario: 5,
          universitario: 5,
          posgrado: 2,
        },
      },
      {
        titulo: 'Cuadro 3. Total del país.',
        total: sumaNivel(nivel),
        categorias: nivel,
      },
    )

    expect(combinada.categorias['nunca-asistio']).toBeUndefined()
    expect(combinada.categorias.asiste).toBeUndefined()
    expect(combinada.categorias['sin-instruccion']).toBe(1 + 20 + 4)
    expect(combinada.categorias['primario-incompleto']).toBe(2 + 4 + 6)
    expect(combinada.categorias['egb-completo']).toBeUndefined()
    expect(combinada.total).toBe(suma(combinada.categorias))
  })
})

describe('construirEducacionPublica', () => {
  it('maps CABA comunas to geo ids and checks province sums', () => {
    const valores = valoresPublicados()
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
    expect(publicado.pais.metodologia).toBeTruthy()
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
    expect(pais.metodologia).toContain('5 años y más')
    expect(pais.poblacionBase).toBe(
      'Población en viviendas particulares de 5 años y más',
    )
    expect(pais.categorias.map(item => item.id)).toEqual(CATEGORIA_IDS)
    expect(pais.categorias[0].id).toBe('sin-instruccion')
    expect(pais.categorias.at(-1).id).toBe('sin-dato')
    expect(pais.pais.categorias.asiste).toBeUndefined()
    expect(pais.pais.categorias['nunca-asistio']).toBeUndefined()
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

  it('publishes the 25+ series with the same category contract', async () => {
    const pais = JSON.parse(
      await readFile(
        'datos/v1/censo/2022/educacion/25-y-mas/index.json',
        'utf8',
      ),
    )
    const departamentos = JSON.parse(
      await readFile(
        'datos/v1/censo/2022/educacion/25-y-mas/departamentos/index.json',
        'utf8',
      ),
    )
    const cincoMas = JSON.parse(
      await readFile('datos/v1/censo/2022/educacion/index.json', 'utf8'),
    )

    expect(pais.poblacionBase).toBe(
      'Población en viviendas particulares de 25 años y más',
    )
    expect(pais.metodologia).toContain('25 años y más')
    expect(pais.categorias.map(item => item.id)).toEqual(CATEGORIA_IDS)
    expect(pais.pais.total).toBeLessThan(cincoMas.pais.total)
    expect(pais.provincias).toHaveLength(24)
    expect(departamentos.departamentos).toHaveLength(527)
    expect(verificarConsistenciaEducacion(pais, departamentos).pais).toBe(
      pais.pais.total,
    )
  })
})
