import * as XLSX from 'xlsx'

function libroDesdeHojas(hojas) {
  const libro = XLSX.utils.book_new()
  for (const [nombre, filas] of Object.entries(hojas)) {
    XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet(filas), nombre)
  }
  return XLSX.write(libro, { type: 'buffer', bookType: 'xlsx' })
}

function hojaDeciles({
  titulo,
  medios,
  participaciones,
  desde,
  hasta,
  totalMedio,
  totalEtiqueta,
}) {
  const filas = [
    [titulo],
    [],
    [
      'Número de decil',
      'Escala de ingreso (en $)',
      null,
      'Población',
      null,
      'Ingreso (en $)',
    ],
    [
      null,
      'Desde',
      'Hasta',
      'Población por decil',
      'Porcentaje de personas',
      'Ingreso total por decil',
      'Porcentaje del ingreso',
      'Ingreso medio por decil',
    ],
    [],
  ]

  for (let decil = 1; decil <= 10; decil++) {
    filas.push([
      decil,
      desde[decil - 1],
      hasta[decil - 1],
      1000,
      10,
      medios[decil - 1] * 1000,
      participaciones[decil - 1],
      medios[decil - 1],
    ])
  }

  filas.push([
    totalEtiqueta,
    null,
    null,
    10000,
    100,
    totalMedio * 10000,
    100,
    totalMedio,
  ])
  return filas
}

const DESDE_PC = [
  0, 188571, 266667, 350000, 418000, 500000, 600000, 750000, 950000, 1333333,
]
const HASTA_PC = [
  188571, 266667, 350000, 418000, 500000, 600000, 750000, 950000, 1333333,
  25000000,
]
const MEDIOS_PC = [
  124142, 227465, 309488, 382359, 453377, 543105, 665595, 835034, 1123414,
  2221170,
]
const PART_PC = [1.8, 3.3, 4.5, 5.6, 6.6, 7.9, 9.7, 12.1, 16.3, 32.3]

const DESDE_IND = [
  5000, 300000, 400000, 500000, 660000, 800000, 1000000, 1200000, 1500000,
  2000000,
]
const HASTA_IND = [
  300000, 400000, 500000, 660000, 800000, 1000000, 1200000, 1500000, 2000000,
  70000000,
]
const MEDIOS_IND = [
  167820, 351017, 443411, 568895, 749325, 918102, 1094282, 1370135, 1768248,
  3512458,
]
const PART_IND = [1.5, 3.2, 4.1, 5.2, 6.9, 8.4, 10, 12.6, 16.1, 32.1]

export function libroPerCapitaFixture() {
  return libroDesdeHojas({
    '2do trimestre 2026': hojaDeciles({
      titulo:
        'Población total según ingreso per cápita familiar. Total 31 aglomerados urbanos. Segundo trimestre de 2026*',
      medios: MEDIOS_PC,
      participaciones: PART_PC,
      desde: DESDE_PC,
      hasta: HASTA_PC,
      totalMedio: 688496,
      totalEtiqueta: 'Población total (1)',
    }),
    '2º trimestre 2016': hojaDeciles({
      titulo:
        'Población total según ingreso per cápita familiar. Total de aglomerados urbanos. Segundo trimestre de 2016',
      medios: [950, 1828, 2475, 3136, 3893, 4734, 5717, 7173, 9585, 18037],
      participaciones: [1.7, 3.2, 4.3, 5.5, 6.8, 8.2, 9.9, 12.5, 16.7, 31.3],
      desde: [0, 1473, 2150, 2800, 3500, 4333, 5067, 6333, 8250, 11425],
      hasta: [1473, 2150, 2800, 3500, 4333, 5067, 6333, 8250, 11400, 239333],
      totalMedio: 5752,
      totalEtiqueta: 'Población con y sin ingresos',
    }),
  })
}

export function libroIndividualFixture() {
  return libroDesdeHojas({
    '2do trimestre 2026': hojaDeciles({
      titulo:
        'Población total según escala de ingreso individual. Total 31 aglomerados urbanos. Segundo trimestre 2026*',
      medios: MEDIOS_IND,
      participaciones: PART_IND,
      desde: DESDE_IND,
      hasta: HASTA_IND,
      totalMedio: 1094136,
      totalEtiqueta: 'Población con ingresos (1) (2)',
    }),
  })
}

export function libroGiniFixture() {
  return libroDesdeHojas({
    coeficiente_gini: [
      ['Coeficiente de Gini del ingreso per cápita familiar de las personas.'],
      ['Total de aglomerados urbanos. Años 1996-2026'],
      ['Año', 'Mes o trimestre', 'Coeficiente de Gini'],
      ['EPH continua 2016-2025'],
      [2016, '2° trim ', 0.42713],
      [2026, '1° trim ', 0.442],
      [null, '2° trim*', 0.428],
    ],
  })
}

export function libroInformeFixture() {
  return libroDesdeHojas({
    'Cuadro 2.1': [
      [
        'Cuadro 2.1 Brecha de ingresos por medianas y promedios del ingreso per cápita familiar de la población. Total 31 aglomerados urbanos.',
      ],
      ['Primer trimestre 2017-segundo trimestre 2026*'],
      [],
      ['Período', null, 'Mediana', null, null, 'Promedio'],
      [
        null,
        null,
        'Decil 10',
        'Decil 1',
        'Decil 10/Decil 1',
        'Decil 10',
        'Decil 1',
        'Decil 10/Decil 1',
      ],
      [2026, '1°', 2081317, 143300, 15, 2435937, 130550, 19],
      [null, '2°*', 1800000, 134000, 13, 2221170, 124142, 18],
    ],
    'Cuadro 2.2': [
      [
        'Cuadro 2.2 Población con ingresos inferiores al 50% de la mediana del ingreso per cápita familiar de las personas. Total 31 aglomerados urbanos.',
      ],
      [],
      [],
      [
        'Período',
        null,
        'Valor en $ del 50% de la mediana ',
        'Población con ingresos iguales o superiores al 50% de la mediana',
        'Población con ingresos inferiores al 50% de la mediana',
        'Total',
        'Coeficiente de Gini',
      ],
      [null, null, '$', '%'],
      [2016, '2°', 2167, 79.6, 20.4, 100, 0.427],
      [2026, '1°', 250000, 83.4, 16.6, 100, 0.442],
      [null, '2°*', 250000, 82.7, 17.3, 100, 0.428],
    ],
  })
}

export function libroInformeAnchoFixture() {
  return libroDesdeHojas({
    'Cuadro 2.1 a 2.3': [
      [
        'Cuadro 2.1 Brecha de ingresos por medianas y promedios del ingreso per cápita familiar de la población. Total 31 aglomerados urbanos.',
      ],
      ['Cuarto trimestre 2025-segundo trimestre 2026'],
      [null, 2025, 2026, null],
      [null, '4°', '1°', '2°'],
      ['Mediana decil 10/decil 1', 13, 15, 13],
      ['Promedio decil 10/decil 1', 18, 19, 18],
    ],
    'Cuadro 2.4': [
      [
        'Cuadro 2.4 Población con ingresos inferiores al 50% de la mediana del ingreso per cápita familiar de las personas.',
      ],
      ['Indicador', null, 2025, 2026, null],
      [null, null, '4°', '1°', '2°'],
      ['Valor en $ del 50% de la mediana ', '$', 225000, 250000, 250000],
    ],
  })
}

export const MUESTRA_DECILES_2026 = {
  perCapitaDecil1: {
    periodo: '2026-T2',
    tipo: 'per-capita-familiar',
    decil: 1,
    ingresoMedio: 124142,
    participacion: 1.8,
    limiteInferior: 0,
    limiteSuperior: 188571,
  },
}
