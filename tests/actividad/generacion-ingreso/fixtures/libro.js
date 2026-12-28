import * as XLSX from 'xlsx'
import {
  HOJAS_INGRESOS,
  HOJAS_PARTICIPACION,
  HOJAS_PUESTOS,
  SECTORES_CGI,
} from '@/actividad/generacion-ingreso/catalogo.js'

const VALORES = {
  Puestos: 22565.8,
  'Puestos AR': 10879.69,
  'Puestos ANR': 5600.69,
  'Puestos NA': 6085.42,
  Horas: 1000,
  'Horas AR': 500,
  'Horas ANR': 300,
  'Horas NA': 200,
  VAB_pb: 1000,
  RTA: 429.4,
  IBM: 100,
  'T-S': -10,
  EEB: 480.6,
  'RTA pp': 42.94,
  'IBM pp': 10,
  'T-S pp': -1,
  'EEB pp': 48.06,
}

function hoja(nombre, conResidual) {
  const valor = VALORES[nombre]
  const filas = [
    [`${nombre} por sector`],
    [],
    ['Sector de actividad económica', null, 2016, null, null, '2026 (2)'],
    [null, null, '4º trimestre', 'Total', null, '2º trimestre'],
    [null, null, 'Miles'],
    [],
  ]
  for (const sector of SECTORES_CGI) {
    if (sector.tipo === 'residual' && !conResidual) continue
    const codigo = /^[A-P]$/.test(sector.id) ? sector.id : null
    const etiqueta =
      sector.id === 'sector-publico' ? `${sector.nombre} (1)` : sector.nombre
    const celda = sector.id === 'L' && nombre === 'Puestos NA' ? '///' : valor
    filas.push([codigo, etiqueta, celda, 999999, null, celda])
  }
  filas.push(['(1) Nota del sector público.'])
  filas.push(['(2) Datos preliminares.'])
  filas.push(['Nota: Serie 2016-2023. Datos definitivos.'])
  filas.push(['Fuente: INDEC. Dirección Nacional de Cuentas Nacionales.'])
  return filas
}

export function hojasCgiFixture() {
  const hojas = {}
  for (const nombre of Object.values(HOJAS_PUESTOS)) {
    hojas[nombre] = hoja(nombre, false)
  }
  for (const nombre of [
    ...Object.values(HOJAS_INGRESOS),
    ...Object.values(HOJAS_PARTICIPACION),
  ]) {
    hojas[nombre] = hoja(nombre, true)
  }
  return hojas
}

export function libroCgiFixture(editar) {
  const hojas = hojasCgiFixture()
  editar?.(hojas)
  const libro = XLSX.utils.book_new()
  for (const [nombre, filas] of Object.entries(hojas)) {
    XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet(filas), nombre)
  }
  return XLSX.write(libro, { type: 'buffer', bookType: 'xlsx' })
}
