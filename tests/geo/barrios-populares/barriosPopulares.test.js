import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { construirBarriosPublicos } from '@/geo/barrios-populares/normalizacion/construirBarrios.js'
import {
  centroideGeometria,
  puntoEnGeometria,
} from '@/geo/barrios-populares/normalizacion/geometria.js'
import { parsearCsvBarrios } from '@/geo/barrios-populares/parseo/parsearBarrios.js'

const CSV = `id_renabap,nombre_barrio,provincia,departamento,localidad,cantidad_viviendas_aproximadas,cantidad_familias_aproximada
1,Monterrey I,Buenos Aires,Pilar,Presidente Derqui,40,44
2,Villa 31,Ciudad Autónoma de Buenos Aires,Comuna 1,,100,120
`

const GEOJSON = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { id_renabap: 1 },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-58.9, -34.4],
            [-58.8, -34.4],
            [-58.8, -34.3],
            [-58.9, -34.3],
            [-58.9, -34.4],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { id_renabap: 2 },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-58.38, -34.59],
            [-58.37, -34.59],
            [-58.37, -34.58],
            [-58.38, -34.58],
            [-58.38, -34.59],
          ],
        ],
      },
    },
  ],
}

describe('RENABAP parsers', () => {
  it('reads csv rows and polygon centroids', () => {
    const filas = parsearCsvBarrios(CSV)
    expect(filas).toHaveLength(2)
    expect(filas[0].familias).toBe(44)
    const centro = centroideGeometria(GEOJSON.features[0].geometry)
    expect(centro.lon).toBe(-58.85)
    expect(centro.lat).toBe(-34.35)
    expect(puntoEnGeometria(-58.85, -34.35, GEOJSON.features[0].geometry)).toBe(
      true,
    )
  })

  it('assigns barrios by department name', () => {
    const publicado = construirBarriosPublicos({
      csv: CSV,
      geojson: GEOJSON,
      departamentosGeo: [
        {
          id: '06638',
          nombre: 'Pilar',
          provinciaId: '06',
          provinciaNombre: 'Buenos Aires',
        },
        {
          id: '02007',
          nombre: 'Comuna 1',
          provinciaId: '02',
          provinciaNombre: 'Ciudad Autónoma de Buenos Aires',
        },
      ],
      departamentosGeojson: { type: 'FeatureCollection', features: [] },
    })

    expect(publicado.unmatched).toBe(0)
    expect(publicado.resumen.pais).toEqual({ barrios: 2, familias: 164 })
    expect(publicado.puntos.barrios[1].departamentoId).toBe('02007')
  })
})

describe('published RENABAP JSON', () => {
  it('matches the public contract', async () => {
    const resumen = JSON.parse(
      await readFile('datos/v1/geo/barrios-populares/index.json', 'utf8'),
    )
    const puntos = JSON.parse(
      await readFile(
        'datos/v1/geo/barrios-populares/puntos/index.json',
        'utf8',
      ),
    )
    const geo = JSON.parse(
      await readFile('datos/v1/geo/departamentos/indice/index.json', 'utf8'),
    )
    const geoIds = new Set(geo.departamentos.map(item => item.id))

    expect(resumen.fuente).toContain('RENABAP')
    expect(resumen.actualizado).toBe('2025-08-27')
    expect(resumen.pais.barrios).toBe(puntos.barrios.length)
    expect(puntos.barrios.length).toBeGreaterThan(6000)
    expect(
      puntos.barrios.every(
        item =>
          geoIds.has(item.departamentoId) &&
          Number.isFinite(item.lat) &&
          Number.isFinite(item.lon),
      ),
    ).toBe(true)
    expect(
      resumen.departamentos.reduce((suma, item) => suma + item.barrios, 0),
    ).toBe(resumen.pais.barrios)
    expect(
      resumen.provincias.reduce((suma, item) => suma + item.familias, 0),
    ).toBe(resumen.pais.familias)
  })
})
