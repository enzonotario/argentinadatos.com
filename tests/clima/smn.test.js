import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  construirEstadoTiempo,
  construirPronostico,
  fusionarTemperaturas,
} from '@/clima/smn/normalizacion/construirClima.js'
import {
  indexarCatalogo,
  resolverEstacion,
} from '@/clima/smn/normalizacion/estaciones.js'
import {
  decodificarSmn,
  fechaDesdePronostico,
  fechaDesdeTextoEspanol,
} from '@/clima/smn/normalizacion/texto.js'
import { parsearEstaciones } from '@/clima/smn/parseo/parsearEstaciones.js'
import {
  parsearEstadoTiempo,
  parsearLineaEstadoTiempo,
  parsearViento,
  unirLineasEstadoTiempo,
} from '@/clima/smn/parseo/parsearEstadoTiempo.js'
import { parsearPronostico } from '@/clima/smn/parseo/parsearPronostico.js'
import { parsearRegtemp } from '@/clima/smn/parseo/parsearRegtemp.js'
import { extraerTextoZip } from '@/clima/smn/extraccion/extraerSmn.js'

const fixtures = join(dirname(fileURLToPath(import.meta.url)), 'fixtures')

function leerBytes(nombre) {
  return readFileSync(join(fixtures, nombre))
}

describe('SMN current weather parsing', () => {
  it('decodes latin1 accents that are invalid UTF-8', () => {
    const bytes = leerBytes('estado_tiempo.txt')
    expect(() =>
      new TextDecoder('utf-8', { fatal: true }).decode(bytes),
    ).toThrow()
    const texto = decodificarSmn(bytes)
    expect(texto).toContain('Bahía Blanca')
    expect(texto).toContain('Benito Juárez')
  })

  it('parses Spanish month dates to ISO', () => {
    expect(fechaDesdeTextoEspanol('23-diciembre-2026')).toBe('2026-12-23')
    expect(fechaDesdeTextoEspanol('1-enero-2026')).toBe('2026-01-01')
    expect(fechaDesdePronostico('23/DIC/2026')).toBe('2026-12-23')
  })

  it('parses a complete observation line', () => {
    const fila = parsearLineaEstadoTiempo(
      'Azul;23-diciembre-2026;15:00;Parcialmente nublado;15 km;26;25.7; 58;Noroeste  14;986.1 / ',
    )
    expect(fila).toMatchObject({
      estacion: 'Azul',
      fecha: '2026-12-23',
      hora: '15:00',
      estadoCielo: 'Parcialmente nublado',
      visibilidadKm: 15,
      temperatura: 26,
      sensacionTermica: 25.7,
      humedad: 58,
      vientoDireccion: 'Noroeste',
      vientoVelocidad: 14,
      presion: 986.1,
    })
  })

  it('maps "No se calcula" to null feels-like and Calma to 0 km/h', () => {
    const filas = parsearEstadoTiempo(leerBytes('estado_tiempo.txt'))
    const bahia = filas.find(fila => fila.estacion === 'Bahía Blanca')
    expect(bahia.sensacionTermica).toBeNull()
    expect(bahia.temperatura).toBe(30.8)

    const quiaca = filas.find(fila => fila.estacion === 'La Quiaca')
    expect(quiaca.vientoDireccion).toBe('Calma')
    expect(quiaca.vientoVelocidad).toBe(0)
    expect(quiaca.presion).toBe(672)

    expect(parsearViento('Calma')).toEqual({
      vientoDireccion: 'Calma',
      vientoVelocidad: 0,
    })
  })

  it('joins wrapped records whose fields continue on the next line', () => {
    const bytes = leerBytes('estado_tiempo_wrap.txt')
    const lineas = unirLineasEstadoTiempo(decodificarSmn(bytes))
    expect(lineas).toHaveLength(2)
    const filas = parsearEstadoTiempo(bytes)
    expect(filas[1].estacion).toBe('Bahía Blanca')
    expect(filas[1].sensacionTermica).toBeNull()
    expect(filas[1].vientoVelocidad).toBe(20)
  })

  it('parses every trimmed real observation, including leading spaces', () => {
    const filas = parsearEstadoTiempo(leerBytes('estado_tiempo.txt'))
    expect(filas).toHaveLength(12)
    expect(filas[0].estacion).toBe('Azul')
    expect(filas.at(-1).estacion).toBe('Base Belgrano II')
    expect(filas.find(f => f.estacion === 'Junín').estadoCielo).toContain(
      'tormenta',
    )
  })
})

describe('SMN 5-day forecast parsing', () => {
  it('parses station blocks into 3-hour rows', () => {
    const bloques = parsearPronostico(leerBytes('pronostico_5dias.txt'))
    expect(bloques.map(b => b.estacion)).toEqual(['AEROPARQUE', 'AZUL_AERO'])
    expect(bloques[0].pronostico).toHaveLength(40)
    expect(bloques[0].pronostico[0]).toEqual({
      fecha: '2026-12-23',
      hora: '00:00',
      temperatura: 20.1,
      vientoDireccion: 355,
      vientoVelocidad: 1,
      precipitacion: 2,
    })
    expect(bloques[1].pronostico[0].temperatura).toBe(18.1)
  })
})

describe('SMN station catalog and daily temperatures', () => {
  it('parses fixed-width stations and rejoins wrapped names', () => {
    const catalogo = parsearEstaciones(leerBytes('estaciones_smn.txt'))
    const azul = catalogo.find(fila => fila.estacion === 'AZUL AERO')
    expect(azul.provincia).toBe('Buenos Aires')
    expect(azul.lat).toBeCloseTo(-36.8167, 3)
    expect(azul.lon).toBeCloseTo(-59.8833, 3)
    expect(azul.altitud).toBe(147)
    expect(azul.oaci).toBe('SAZA')

    const saenz = catalogo.find(fila =>
      fila.estacion.startsWith('PRESIDENCIA ROQUE SAENZ PEÑA'),
    )
    expect(saenz.estacion).toBe('PRESIDENCIA ROQUE SAENZ PEÑA AERO')
    expect(saenz.provincia).toBe('Chaco')
    expect(saenz.oaci).toBe('SARS')
  })

  it('matches observation names to catalog coordinates', () => {
    const catalogo = parsearEstaciones(leerBytes('estaciones_smn.txt'))
    const indice = indexarCatalogo(catalogo)
    expect(resolverEstacion('Azul', indice).slug).toBe('azul')
    expect(resolverEstacion('Bahía Blanca', indice).provincia).toBe(
      'Buenos Aires',
    )
    expect(resolverEstacion('AEROPARQUE', indice).provincia).toBe(
      'Ciudad Autónoma de Buenos Aires',
    )

    const conQuiaca = indexarCatalogo([
      ...catalogo,
      {
        estacion: 'LA QUIACA OBSERVATORIO',
        provincia: 'Jujuy',
        lat: -22.1,
        lon: -65.6,
        altitud: 3459,
        numero: 87007,
        oaci: 'SASQ',
      },
    ])
    expect(resolverEstacion('La Quiaca', conQuiaca).slug).toBe(
      'la-quiaca-observatorio',
    )
    expect(resolverEstacion('LA_QUIACA_OBS', conQuiaca).lat).toBe(-22.1)

    const estado = construirEstadoTiempo(
      parsearEstadoTiempo(leerBytes('estado_tiempo.txt')),
      catalogo,
    )
    const azul = estado.find(fila => fila.estacion === 'Azul')
    expect(azul.lat).toBeCloseTo(-36.8167, 3)
    expect(azul.slug).toBe('azul')
  })

  it('fills coordinates from the manual table when the catalog has no match', () => {
    const indice = indexarCatalogo(
      parsearEstaciones(leerBytes('estaciones_smn.txt')),
    )

    expect(
      resolverEstacion('Mount Pleasant Airport (Islas Malvinas)', indice),
    ).toMatchObject({
      slug: 'mount-pleasant-airport-islas-malvinas',
      provincia: 'Tierra del Fuego',
      lat: -51.8228,
      lon: -58.4472,
      estacionCatalogo: null,
    })
    expect(resolverEstacion('Cipolletti', indice)).toMatchObject({
      slug: 'cipolletti',
      provincia: 'Río Negro',
      lat: -38.9333,
      lon: -67.9833,
    })
    expect(resolverEstacion('Río Colorado', indice)).toMatchObject({
      slug: 'rio-colorado',
      provincia: 'Río Negro',
      lat: -38.9833,
      lon: -64.0833,
    })
    expect(resolverEstacion('Santa Fe', indice)).toMatchObject({
      slug: 'santa-fe',
      provincia: 'Santa Fe',
      lat: -31.6333,
      lon: -60.7,
    })
    expect(resolverEstacion('SAN_CARLOS_(MZA)', indice)).toMatchObject({
      slug: 'san-carlos-mza',
      provincia: 'Mendoza',
      lat: -33.7742,
      lon: -69.0461,
      estacionCatalogo: null,
    })
    expect(resolverEstacion('CORONEL_PRINGLES_AERO', indice)).toMatchObject({
      slug: 'coronel-pringles',
      provincia: 'Buenos Aires',
      lat: -37.9667,
      lon: -61.3333,
    })
    expect(resolverEstacion('EL_TREBOL', indice)).toMatchObject({
      slug: 'el-trebol',
      provincia: 'Santa Fe',
      lat: -32.2,
      lon: -61.7,
    })
    expect(resolverEstacion('SANTA_TERESITA_AERO', indice)).toMatchObject({
      slug: 'santa-teresita',
      provincia: 'Buenos Aires',
      lat: -36.5425,
      lon: -56.7217,
    })
    expect(resolverEstacion('SAN_MIGUEL', indice)).toMatchObject({
      slug: 'san-miguel',
      provincia: 'Buenos Aires',
      lat: -34.55,
      lon: -58.7333,
    })
    expect(resolverEstacion('Sauce Viejo', indice).slug).toBe('sauce-viejo')
    expect(resolverEstacion('Estacion Inventada', indice)).toMatchObject({
      slug: 'estacion-inventada',
      provincia: null,
      lat: null,
      lon: null,
    })
  })

  it('lets catalog coordinates win over the manual override table', () => {
    const indice = indexarCatalogo([
      {
        estacion: 'CIPOLLETTI',
        provincia: 'Neuquén',
        lat: -38.9,
        lon: -68,
        altitud: 265,
        numero: 1,
        oaci: 'TEST',
      },
    ])
    expect(resolverEstacion('Cipolletti', indice)).toMatchObject({
      slug: 'cipolletti',
      provincia: 'Neuquén',
      lat: -38.9,
      lon: -68,
      estacionCatalogo: 'CIPOLLETTI',
    })
  })

  it('applies the same unmatched-station fallback to estado, pronostico and temperaturas', () => {
    const catalogo = parsearEstaciones(leerBytes('estaciones_smn.txt'))
    const estado = construirEstadoTiempo(
      [
        {
          estacion: 'Santa Fe',
          fecha: '2026-12-23',
          hora: '15:00',
          estadoCielo: 'Despejado',
          visibilidadKm: 10,
          temperatura: 30,
          sensacionTermica: 31,
          humedad: 40,
          vientoDireccion: 'Norte',
          vientoVelocidad: 10,
          presion: 1010,
        },
      ],
      catalogo,
    )
    expect(estado[0]).toMatchObject({
      slug: 'santa-fe',
      provincia: 'Santa Fe',
      lat: -31.6333,
      lon: -60.7,
    })

    const pronostico = construirPronostico(
      [
        { estacion: 'CIPOLLETTI', pronostico: [] },
        { estacion: 'RIO_COLORADO', pronostico: [] },
      ],
      catalogo,
    )
    expect(pronostico[0]).toMatchObject({
      slug: 'cipolletti',
      provincia: 'Río Negro',
      lat: -38.9333,
      lon: -67.9833,
    })
    expect(pronostico[1]).toMatchObject({
      slug: 'rio-colorado',
      provincia: 'Río Negro',
      lat: -38.9833,
      lon: -64.0833,
    })

    const pronosticoSanCarlos = construirPronostico(
      [{ estacion: 'SAN_CARLOS_(MZA)', pronostico: [] }],
      catalogo,
    )
    expect(pronosticoSanCarlos[0]).toMatchObject({
      slug: 'san-carlos-mza',
      provincia: 'Mendoza',
      lat: -33.7742,
      lon: -69.0461,
    })

    const temperaturas = fusionarTemperaturas(
      [],
      [
        {
          fecha: '2026-12-22',
          estacion: 'SANTA FE',
          temperaturaMaxima: 32,
          temperaturaMinima: 18,
        },
      ],
      catalogo,
    )
    expect(temperaturas[0]).toMatchObject({
      slug: 'santa-fe',
      provincia: 'Santa Fe',
      lat: -31.6333,
      lon: -60.7,
    })
  })

  it('parses daily max/min including blank and negative values', () => {
    const filas = parsearRegtemp(leerBytes('registro_temperatura.txt'))
    const aero = filas.find(fila => fila.estacion === 'AEROPARQUE AERO')
    expect(aero).toMatchObject({
      fecha: '2026-12-22',
      temperaturaMaxima: 30.5,
      temperaturaMinima: 24.8,
    })
    const belgrano = filas.find(fila => fila.estacion === 'BASE BELGRANO II')
    expect(belgrano.temperaturaMinima).toBe(-4.2)
    const campo = filas.find(fila => fila.estacion === 'CAMPO DE MAYO AERO')
    expect(campo.temperaturaMaxima).toBeNull()
    expect(campo.temperaturaMinima).toBe(20.2)
    const laboulaye = filas.find(fila => fila.estacion === 'LABOULAYE AERO')
    expect(laboulaye.temperaturaMaxima).toBeNull()
    expect(laboulaye.temperaturaMinima).toBeNull()
  })

  it('upserts compact daily temperature history by station', () => {
    const catalogo = parsearEstaciones(leerBytes('estaciones_smn.txt'))
    const primeros = fusionarTemperaturas(
      [],
      parsearRegtemp(leerBytes('registro_temperatura.txt')),
      catalogo,
    )
    const azul = primeros.find(grupo => grupo.slug === 'azul')
    expect(azul.serie).toEqual([
      {
        fecha: '2026-12-22',
        temperaturaMaxima: 32.6,
        temperaturaMinima: 15.8,
      },
    ])

    const fusion = fusionarTemperaturas(
      primeros,
      [
        {
          fecha: '2026-12-22',
          estacion: 'AZUL AERO',
          temperaturaMaxima: 33,
          temperaturaMinima: 16,
        },
        {
          fecha: '2026-12-23',
          estacion: 'AZUL AERO',
          temperaturaMaxima: 31,
          temperaturaMinima: 14,
        },
      ],
      catalogo,
    )
    const azul2 = fusion.find(grupo => grupo.slug === 'azul')
    expect(azul2.serie).toHaveLength(2)
    expect(azul2.serie[0].temperaturaMaxima).toBe(33)
  })

  it('enriches forecast blocks with catalog slugs', () => {
    const catalogo = parsearEstaciones(leerBytes('estaciones_smn.txt'))
    const bloques = construirPronostico(
      parsearPronostico(leerBytes('pronostico_5dias.txt')),
      catalogo,
    )
    expect(bloques[0].slug).toBe('aeroparque')
    expect(bloques[1].slug).toBe('azul')
  })
})

describe('SMN ZIP extraction', () => {
  it('extracts the real current-weather ZIP and keeps latin1 accents', () => {
    const texto = extraerTextoZip(leerBytes('tiepre.zip'), 'estado del tiempo')
    const filas = parsearEstadoTiempo(texto)
    expect(filas.length).toBeGreaterThan(100)
    expect(filas.some(fila => fila.estacion === 'Bahía Blanca')).toBe(true)
  })
})
