import * as XLSX from 'xlsx'
import { areasPublicadasCuadro } from '@/eph/normalizacion/areas.js'

function libroDesdeHojas(hojas) {
  const libro = XLSX.utils.book_new()
  for (const [nombre, filas] of Object.entries(hojas)) {
    XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet(filas), nombre)
  }
  return XLSX.write(libro, { type: 'buffer', bookType: 'xlsx' })
}

function nombrePlanilla(area) {
  if (area.id === '00') return 'Total 31 aglomerados urbanos (1) (2)'
  if (area.id === '08') return 'Gran Resistencia (1)'
  if (area.id === '26') return 'Gran San Luis'
  if (area.id === '33') return 'Partidos del GBA'
  return area.nombre
}

export function filasPobrezaFixture({ omitir } = {}) {
  const areas = areasPublicadasCuadro().filter(area => area.id !== omitir)
  const encabezadoPeriodo = [
    'Área geográfica',
    '2 semestre 2019',
    null,
    null,
    null,
    '1 semestre 2026*',
    null,
    null,
  ]
  const encabezadoUnidad = [
    null,
    'Hogares',
    null,
    'Personas',
    null,
    'Hogares',
    null,
    'Personas',
  ]

  const filasBase = [
    ['Cuadro de incidencia'],
    [],
    encabezadoPeriodo,
    encabezadoUnidad,
    ['Regiones'],
  ]

  for (const area of areas) {
    const resistencia2019 = area.id === '08'
    filasBase.push([
      nombrePlanilla(area),
      resistencia2019 ? '///' : 20.1,
      null,
      resistencia2019 ? '///' : 30.2,
      null,
      area.id === '08' ? 40.3 : 24.4,
      null,
      area.id === '08' ? 48.6 : 32.3,
    ])
  }

  filasBase.push(['Aglomerados del Interior'])
  filasBase.push([
    '(1) Los resultados del segundo semestre de 2019 no incluyen Gran Resistencia.',
  ])
  return filasBase
}

export function libroPobrezaFixture(opciones) {
  return libroDesdeHojas({
    'Cuadro 4.3': filasPobrezaFixture(opciones),
    'Cuadro 4.4': filasPobrezaFixture(opciones),
  })
}

export function libroMercadoFixture({ omitir } = {}) {
  const areas = areasPublicadasCuadro().filter(area => area.id !== omitir)
  const encabezadoAnio = [
    'Área geográfica',
    'Año 2019',
    null,
    null,
    null,
    'Año 2026',
  ]
  const encabezadoTrimestre = [null, '2°', '3°(1)', '4°', null, '3°*']

  function hoja(titulo, valor) {
    const filas = [
      [titulo],
      [],
      encabezadoAnio,
      ['Trimestre'],
      encabezadoTrimestre,
      [],
    ]
    filas.push(['Regiones'])
    for (const area of areas) {
      const resistencia = area.id === '08'
      filas.push([
        area.id === '26' ? 'Gran San Luis' : area.nombre,
        valor,
        resistencia ? '*' : valor + 0.14,
        valor + 0.2,
        null,
        area.id === '32' ? 57.1 : valor + 1,
      ])
    }
    filas.push(['Aglomerados del interior'])
    filas.push([
      '(1) Los resultados del tercer trimestre de 2019 no incluyen Gran Resistencia.',
    ])
    return filas
  }

  return libroDesdeHojas({
    'Cuadro 1.6': hoja('Tasa de actividad', 46),
    'Cuadro 1.7': hoja('Tasa de empleo', 42),
    'Cuadro 1.8': hoja('Tasa de desocupación', 8),
    'Cuadro 1.10': hoja('Tasa de subocupación', 11),
  })
}
