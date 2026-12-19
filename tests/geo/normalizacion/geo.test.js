import { describe, expect, it } from 'vitest'
import {
  normalizarDepartamentos,
  normalizarProvincias,
} from '@/geo/normalizacion/normalizarGeojson.js'
import { douglasPeucker } from '@/geo/normalizacion/simplificarGeometria.js'
import {
  indexarDepartamentosPorNombre,
  parsearPoblacionPdfLayout,
} from '@/geo/normalizacion/parsearPoblacion.js'

describe('normalizarGeojson', () => {
  it('keeps only compact department properties', () => {
    const coleccion = normalizarDepartamentos({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {
            id: '82084',
            nombre: 'Rosario',
            provincia: { id: '82', nombre: 'Santa Fe' },
            fuente: 'IGN',
          },
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [-60.1234567, -32.9876543],
                [-60.12, -32.98],
                [-60.11, -32.99],
                [-60.1234567, -32.9876543],
              ],
            ],
          },
        },
      ],
    })

    expect(coleccion.features[0].properties).toEqual({
      id: '82084',
      nombre: 'Rosario',
      provinciaId: '82',
      provinciaNombre: 'Santa Fe',
    })
    expect(coleccion.features[0].geometry.coordinates[0][0]).toEqual([
      -60.12346, -32.98765,
    ])
  })

  it('uses province id as provinciaId', () => {
    const coleccion = normalizarProvincias({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { id: '82', nombre: 'Santa Fe' },
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [0, 0],
                [1, 0],
                [1, 1],
                [0, 0],
              ],
            ],
          },
        },
      ],
    })

    expect(coleccion.features[0].properties.provinciaId).toBe('82')
    expect(coleccion.features[0].properties.provinciaNombre).toBe('Santa Fe')
  })
})

describe('douglasPeucker', () => {
  it('drops colinear interior points', () => {
    const simple = douglasPeucker(
      [
        [0, 0],
        [1, 0],
        [2, 0],
      ],
      0.01,
    )
    expect(simple).toEqual([
      [0, 0],
      [2, 0],
    ])
  })
})

describe('parsearPoblacionPdfLayout', () => {
  it('reads both-sex CABA and numbered department names', () => {
    const texto = `
Cuadro 1.1 Población estimada al 1° de julio de cada año calendario por sexo, según comuna.
           Ciudad Autónoma de Buenos Aires. Años 2010-2025
                                             Ambos sexos
Comuna                2010      2011        2012         2013         2014          2015         2016          2017
Total               3.028.481 3.033.639 3.038.860 3.044.076 3.049.229 3.054.267                3.059.122    3.063.728
1                     243.946   245.308   246.689   248.069   249.433   250.770                  252.053      253.271
                                                   Varones
Cuadro 1.4 Población estimada al 1° de julio de cada año calendario por sexo, según departamento.
           Provincia del Chaco. Años 2010-2025
                                                          Ambos sexos
Departamento                      2010       2011        2012         2013         2014          2015         2016          2017
12 de Octubre                      22.779    23.137    23.495     23.854     24.214    24.570                  24.925       25.278
                                                   Varones
`
    const indice = indexarDepartamentosPorNombre({
      features: [
        {
          properties: {
            id: '02007',
            nombre: 'Comuna 1',
            provinciaId: '02',
          },
        },
        {
          properties: {
            id: '22039',
            nombre: '12 de Octubre',
            provinciaId: '22',
          },
        },
      ],
    })

    const filas = parsearPoblacionPdfLayout(texto, indice)
    expect(filas).toContainEqual({ id: '02007', anio: 2010, poblacion: 243946 })
    expect(filas).toContainEqual({ id: '22039', anio: 2010, poblacion: 22779 })
    expect(filas.some(fila => fila.anio === 2022)).toBe(false)
  })
})
