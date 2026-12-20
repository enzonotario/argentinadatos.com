import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx'
import { construirIpc } from '@/finanzas/indices/ipc/normalizacion/construirIpc.js'
import { construirSalarios } from '@/finanzas/indices/ipc/normalizacion/construirSalarios.js'
import {
  idApertura,
  periodoMensual,
} from '@/finanzas/indices/ipc/normalizacion/periodos.js'
import {
  parsearImportanciaRegiones,
  parsearPonderacionesAperturas,
  parsearPonderadoresIpc,
} from '@/finanzas/indices/ipc/parseo/parsearPonderaciones.js'

const ipc = JSON.parse(
  await readFile(new URL('./fixtures/ipc.json', import.meta.url), 'utf8'),
)
const salarios = JSON.parse(
  await readFile(new URL('./fixtures/salarios.json', import.meta.url), 'utf8'),
)

function libro(hojas) {
  const workbook = XLSX.utils.book_new()
  for (const [nombre, filas] of Object.entries(hojas)) {
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.aoa_to_sheet(filas),
      nombre,
    )
  }
  return XLSX.write(workbook, { type: 'buffer', bookType: 'xls' })
}

const ponderadores = libro({
  Hoja1: [
    [
      'Estructura de ponderaciones regionales del IPC. Diciembre de 2016. En porcentaje',
    ],
    [],
    [
      'Código',
      'Descripción',
      'GBA',
      'Pampeana',
      'Noreste',
      'Noroeste',
      'Cuyo',
      'Patagonia',
    ],
    ['0', 'NIVEL GENERAL', 1, 1, 1, 1, 1, 1],
    [
      '01',
      'Alimentos y bebidas no alcohólicas',
      0.2344,
      0.2865,
      0.353,
      0.3467,
      0.2842,
      0.2743,
    ],
    ['01.1', 'Alimentos', 0.2033, 0.2573, 0.3166, 0.3031, 0.2547, 0.2477],
    [
      '01.1.1',
      'Pan y cereales',
      0.0405,
      0.0502,
      0.0659,
      0.0649,
      0.0521,
      0.0461,
    ],
    [
      '03.1',
      'Prendas de vestir y materiales',
      0.0633,
      0.0768,
      0.0797,
      0.0838,
      0.0826,
      0.0896,
    ],
    [
      '04.3',
      'Mantenimiento y reparación de la vivienda',
      0.0123,
      0.0116,
      0.0112,
      0.0071,
      0.0117,
      0.0103,
    ],
  ],
})

const aperturas = libro({
  Ponderaciones: [
    ['Ponderaciones de la canasta según categorias a diciembre de 2016'],
    [
      'Categorias',
      'GBA',
      'Pampeana',
      'Noreste',
      'Noroeste',
      'Cuyo',
      'Patagonia',
    ],
    ['Núcleo', 0.67, 0.687, 0.699, 0.693, 0.675, 0.676],
    ['Fuente: INDEC'],
    [
      'Ponderaciones de la canasta según bienes y servicios a diciembre de 2016',
    ],
    [
      'Bienes y servicios',
      'GBA',
      'Pampeana',
      'Noreste',
      'Noroeste',
      'Cuyo',
      'Patagonia',
    ],
    ['Bienes', 0.593, 0.701, 0.774, 0.752, 0.712, 0.713],
    ['Fuente: INDEC'],
  ],
})

const divisiones = libro({
  Ponderaciones: [
    ['Divisiones', 'GBA', 'Pampeana', 'NEA', 'NOA', 'Cuyo', 'Patagonia'],
    [
      'Alimentos y bebidas no alcohólicas',
      0.234,
      0.286,
      0.353,
      0.347,
      0.284,
      0.274,
    ],
    [
      'Importancia relativa de la región en el total nacional',
      0.4467,
      0.3419,
      0.0451,
      0.0688,
      0.0518,
      0.0457,
    ],
  ],
})

describe('períodos e ids de IPC', () => {
  it('formatea AAAAMM y arma slugs estables', () => {
    expect(periodoMensual({ periodo: '202611' })).toBe('2026-11')
    expect(idApertura('COICOP Argentina 2019', '01.1.1')).toBe(
      'coicop-argentina-2019-01-1-1',
    )
    expect(idApertura('IPC', '0')).toBe('ipc-0')
  })
})

describe('ponderaciones oficiales de IPC', () => {
  it('lee códigos COICOP, categorías e importancia regional', () => {
    const porCodigo = parsearPonderadoresIpc(ponderadores)
    expect(porCodigo.get('01').gba).toBe(23.44)
    expect(porCodigo.get('01.1.1').patagonia).toBe(4.61)

    const porDescripcion = parsearPonderacionesAperturas(aperturas)
    expect(porDescripcion.get('nucleo').gba).toBe(67)
    expect(porDescripcion.get('bienes').noroeste).toBe(75.2)

    const importancia = parsearImportanciaRegiones(divisiones)
    expect(importancia.gba).toBe(0.4467)
    expect(importancia.noreste).toBe(0.0451)
  })
})

describe('construcción de IPC detallado', () => {
  it('arma catálogo, padres, ponderaciones y series con nulos', () => {
    const publicado = construirIpc(ipc, {
      actualizado: '2026-12-20',
      ponderaciones: {
        porCodigo: parsearPonderadoresIpc(ponderadores),
        porDescripcion: parsearPonderacionesAperturas(aperturas),
        importancia: parsearImportanciaRegiones(divisiones),
      },
    })

    expect(publicado.resumen.ultimo).toEqual({ periodo: '2026-11' })
    expect(publicado.resumen.regiones.map(item => item.id)).toEqual([
      'nacional',
      'gba',
      'pampeana',
      'noreste',
      'noroeste',
      'cuyo',
      'patagonia',
    ])

    const general = publicado.resumen.aperturas.find(
      item => item.id === 'ipc-0',
    )
    expect(general.padreId).toBeNull()
    expect(general.ponderaciones.gba).toBe(100)

    const pan = publicado.resumen.aperturas.find(
      item => item.id === 'coicop-argentina-2019-01-1-1',
    )
    expect(pan.padreId).toBe('coicop-argentina-2019-01-1')
    expect(pan.ponderaciones.gba).toBe(4.05)
    expect(pan.ponderaciones.nacional).toBeGreaterThan(4)

    const nucleo = publicado.resumen.aperturas.find(
      item => item.id === 'estacionales-nucleo-y-regulados-n',
    )
    expect(nucleo.padreId).toBe('ipc-0')
    expect(nucleo.ponderaciones.gba).toBe(67)

    const nacional = publicado.series.find(
      item =>
        item.periodo === '2026-11' &&
        item.regionId === 'nacional' &&
        item.aperturaId === 'ipc-0',
    )
    expect(nacional).toMatchObject({
      indice: 12980.678,
      vm: 1.5,
      via: 31.9,
      vacum: 28.3,
    })

    const abril = publicado.series.find(
      item =>
        item.periodo === '2020-04' &&
        item.regionId === 'gba' &&
        item.aperturaId === 'coicop-argentina-2019-03-1',
    )
    expect(abril.vm).toBeNull()
    expect(abril.indice).toBeNull()
  })
})

describe('construcción de índice de salarios', () => {
  it('agrupa sectores y conserva nulos previos a octubre 2016', () => {
    const publicado = construirSalarios(salarios, {
      actualizado: '2026-12-20',
    })
    expect(publicado.series.map(item => item.periodo)).toEqual([
      '2016-09',
      '2016-10',
      '2026-10',
    ])
    expect(publicado.series[0].total.indice).toBeNull()
    expect(publicado.series[0].privadoRegistrado.indice).not.toBeNull()
    expect(publicado.series.at(-1).total).toMatchObject({
      indice: 10256.69,
      vm: 1.57,
      via: 33.1,
    })
    expect(publicado.series.at(-1).noRegistrado.via).toBe(39.59)
  })
})
