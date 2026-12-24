import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  extraerGapiKey,
  extraerMdConf,
  extraerUrlPoncho,
} from '@/rigi/extraccion/extraerRigi.js'
import {
  construirEvaluacion,
  construirProyectos,
  filasDataset,
} from '@/rigi/normalizacion/construirRigi.js'

const fixtures = join(dirname(fileURLToPath(import.meta.url)), 'fixtures')

function leerTexto(nombre) {
  return readFileSync(join(fixtures, nombre), 'utf8')
}

function leerJson(nombre) {
  return JSON.parse(leerTexto(nombre))
}

describe('RIGI extracción de credenciales', () => {
  it('lee spreadsheet id y hojas desde mdConf', () => {
    expect(extraerMdConf(leerTexto('pagina.html'))).toEqual({
      spreadsheetId: '1eytHJrzUjIFOXI-P1Hx_wbmZiSqPxVle059Djdos6u8',
      sheetName: 'dataset',
      sheetNameValues: 'evaluacion',
    })
  })

  it('resuelve poncho.min.js relativo y extrae gapi_key', () => {
    expect(
      extraerUrlPoncho(
        leerTexto('pagina.html'),
        'https://www.argentina.gob.ar/economia/rigi',
      ),
    ).toBe(
      'https://www.argentina.gob.ar/profiles/argentinagobar/themes/contrib/poncho/js/poncho.min.js',
    )
    expect(extraerGapiKey(leerTexto('poncho.min.js'))).toBe(
      'AIzaSyCq2wEEKL9-6RmX-TkW23qJsrmnFHFf5tY',
    )
  })

  it('devuelve null cuando faltan mdConf o gapi_key', () => {
    expect(extraerMdConf('<html></html>')).toEqual({
      spreadsheetId: null,
      sheetName: null,
      sheetNameValues: null,
    })
    expect(extraerGapiKey('class Other{}')).toBeNull()
  })
})

describe('RIGI normalización de proyectos', () => {
  it('deduplica un proyecto multiprovincia y acepta una fila corta', () => {
    const filas = filasDataset(leerJson('dataset.json').values)
    expect(filas).toHaveLength(4)
    expect(filas[0].descripcion).toBe(
      'Producción no convencional de hidrocarburos.',
    )
    expect(filas[0].impacto).toBe('')
    expect(filas[3].nombre).toBe('Proyecto sin norma')
    expect(filas[3].empresa).toBe('ACME SA')

    const proyectos = construirProyectos(filas)
    expect(proyectos).toHaveLength(3)
    expect(proyectos.map(fila => fila.inversion)).toEqual([50750, 211, 100])

    expect(proyectos[0]).toEqual({
      id: '432602',
      nombre: 'YPF LNG',
      empresa: 'YPF',
      provincias: ['Neuquén', 'Río Negro'],
      sector: 'Petróleo y gas',
      inversion: 50750,
      empleos: 28200,
      descripcion: 'Producción no convencional de hidrocarburos.',
      resolucion:
        'https://www.argentina.gob.ar/normativa/nacional/norma-432602',
      impactoBalanzaComercial: 'Exportaciones de GNL',
    })

    expect(proyectos[1]).toMatchObject({
      id: '408210',
      nombre: 'Parque Solar El Quemado y Anexos',
      provincias: ['Mendoza'],
      impactoBalanzaComercial: null,
    })

    expect(proyectos[2]).toMatchObject({
      id: 'proyecto-sin-norma',
      nombre: 'Proyecto sin norma',
      empresa: 'ACME SA',
      empleos: null,
      resolucion: null,
    })
  })
})

describe('RIGI evaluación', () => {
  it('parsea la fila agregada y mapea sectores', () => {
    expect(construirEvaluacion(leerJson('evaluacion.json').values)).toEqual({
      cantidad: 25,
      inversion: 135250,
      empleos: 124189,
      sectores: {
        petroleoYGas: 12,
        mineria: 10,
        energiaElectrica: 2,
        infraestructura: 1,
        tecnologia: 0,
        siderurgia: 0,
      },
    })
  })
})
