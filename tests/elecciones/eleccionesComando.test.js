import fs from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CALENDARIO_2027 } from '@/elecciones/calendario2027.js'
import {
  ESTADOS_PASO,
  PROVINCIAS,
  RUTAS_RESERVADAS,
} from '@/elecciones/catalogo.js'
import eleccionesComando from '@/elecciones/elecciones.comando.js'
import {
  rutaResultados,
  rutasResultados,
} from '@/elecciones/guardado/guardarElecciones.js'
import {
  construirCalendario,
  construirEleccion,
  registroElecciones,
  validarEleccion,
} from '@/elecciones/normalizacion/construirElecciones.js'
import { crearColores } from '@/elecciones/parseo/parsearAnexos.js'
import { parsearResultados } from '@/elecciones/parseo/parsearResultados.js'
import { ORIGEN, csv, filasFixture, flujo } from './fixtures/dine.js'

const almacen = vi.hoisted(() => new Map())

vi.mock('@/utils/rutas.js', () => ({
  escribirRuta: vi.fn((ruta, contenido) => {
    almacen.set(ruta, contenido)
    return JSON.stringify(contenido)
  }),
  existeRuta: ruta => almacen.has(ruta),
  leerRuta: ruta => almacen.get(ruta) ?? null,
}))

const indice = JSON.parse(
  fs.readFileSync('datos/v1/geo/departamentos/indice/index.json', 'utf8'),
)

async function extraer(origen) {
  const datos = await parsearResultados(flujo(csv(filasFixture())), origen)
  return { ...datos, colores: crearColores(), ambitos: new Map() }
}

describe('election registry', () => {
  it('has unique stable ids that never collide with literal routes', () => {
    const ids = registroElecciones().map(item => item.id)
    for (const id of [
      '2023-nacional-general',
      '2023-nacional-paso',
      '2023-nacional-balotaje',
      '2023-buenos-aires-general',
      '2027-nacional-general',
      '2027-neuquen-general',
      '2027-santa-fe-paso',
    ]) {
      expect(ids).toContain(id)
    }
    expect(ids).not.toContain('2025-nacional-paso')
    for (const reservada of RUTAS_RESERVADAS) {
      expect(ids).not.toContain(reservada)
      expect(() => validarEleccion({ id: reservada })).toThrow(
        /Invalid election id/,
      )
    }
  })

  it('covers every province in 2027 with sourced dates', () => {
    const { elecciones, hitos, sinEleccionProvincial } = CALENDARIO_2027
    const cubiertas = new Set([
      ...elecciones
        .filter(item => item.provincia)
        .map(item => item.provincia.id),
      ...sinEleccionProvincial.map(item => item.provincia.id),
    ])
    expect(cubiertas.size).toBe(PROVINCIAS.length)

    const fuentes = [
      ...elecciones.flatMap(item => item.fuentes),
      ...hitos.map(item => item.fuente),
    ]
    for (const item of fuentes) {
      expect(item.url).toMatch(/^https:\/\//)
      expect(item.url).not.toMatch(/wikipedia/)
    }

    const porId = id => elecciones.find(item => item.id === id)
    expect(porId('2027-nacional-paso').estado).toBe('suspendida')
    expect(porId('2027-corrientes-general').cargos).not.toContain('gobernador')
    expect(porId('2027-santiago-del-estero-general')).toBeUndefined()
    expect(porId('2027-cordoba-general')).toMatchObject({
      fecha: null,
      fechaConfirmada: false,
      simultaneaConNacional: null,
    })
  })

  it('states the PASO status of the nation and every province', () => {
    const registros = registroElecciones().map(item => construirEleccion(item))
    const porId = new Map(registros.map(item => [item.id, item]))
    const { paso } = construirCalendario(CALENDARIO_2027, registros)

    expect(paso).toHaveLength(25)
    const distritos = paso.map(item => item.provincia?.slug ?? 'nacional')
    expect(new Set(distritos).size).toBe(25)
    expect(distritos).toEqual(
      expect.arrayContaining(['nacional', ...PROVINCIAS.map(p => p.slug)]),
    )

    for (const item of paso) {
      expect(ESTADOS_PASO).toContain(item.estado)
      expect(item.ambito).toBe(item.provincia ? 'provincial' : 'nacional')
      if (item.provincia) {
        expect(Object.keys(item.provincia)).toEqual(['id', 'slug', 'nombre'])
      }
      expect(item.nota).toBeTruthy()
      expect(item.fuente.nombre).toBeTruthy()
      expect(item.fuente.url).toMatch(/^https:\/\//)
      expect(item.fuente.url).not.toMatch(/wikipedia/)
      expect(item.fuente.consultado).toMatch(/^\d{4}-\d{2}-\d{2}$/)

      if (['sin-paso', 'sin-datos'].includes(item.estado)) {
        expect(item.eleccionId).toBeNull()
        continue
      }
      const registro = porId.get(item.eleccionId)
      expect(registro?.tipo).toBe('paso')
      if (item.estado === 'convocada') {
        expect(registro.estado).toBe('convocada')
        expect(registro.fecha).toBeTruthy()
      } else {
        expect(registro.fecha).toBeNull()
        expect(registro.estado).toBe(
          item.estado === 'suspendida' ? 'suspendida' : 'prevista',
        )
      }
    }

    expect(porId.has('2027-entre-rios-paso')).toBe(true)
    expect(porId.has('2027-santa-cruz-paso')).toBe(false)
    expect(() =>
      construirCalendario(
        { ...CALENDARIO_2027, paso: CALENDARIO_2027.paso.slice(1) },
        registros,
      ),
    ).toThrow(/every district/)
  })

  it('only marks an election as held when results are imported', () => {
    const eleccion = CALENDARIO_2027.elecciones.find(
      item => item.id === '2027-neuquen-general',
    )
    expect(construirEleccion(eleccion).estado).toBe('convocada')
    expect(
      construirEleccion(eleccion, [
        { cargo: 'gobernador', recuento: 'provisorio' },
      ]).estado,
    ).toBe('realizada')
  })
})

describe('elecciones command', () => {
  beforeEach(() => {
    almacen.clear()
    almacen.set('/geo/departamentos/indice', indice)
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => vi.restoreAllMocks())

  it('publishes results, the registry and empty results for future elections', async () => {
    await eleccionesComando({
      extraer,
      fuentes: [ORIGEN],
      ahora: new Date('2026-12-29'),
    })

    const ruta = '/elecciones/2019-nacional-paso/resultados/presidente'
    expect(almacen.get(ruta).recuento).toBe('provisorio')
    expect(almacen.get(`${ruta}/departamentos`).resultados).toHaveLength(3)
    expect(almacen.get('/elecciones/2019-nacional-paso').resultados).toEqual([
      { cargo: 'presidente', recuento: 'provisorio', ruta: `/v1${ruta}` },
    ])
    expect(
      almacen.get('/elecciones/2019-buenos-aires-paso').resultados,
    ).toHaveLength(1)

    const futura = almacen.get(
      '/elecciones/2027-nacional-general/resultados/presidente',
    )
    expect(futura).toMatchObject({
      recuento: null,
      nacional: null,
      resultados: [],
    })
    expect(
      almacen.get('/elecciones/calendario/2027').jornadas.length,
    ).toBeGreaterThan(24)
    expect(almacen.get('/elecciones/calendario/2027').paso).toHaveLength(25)
    expect(almacen.get('/elecciones')[0]).not.toHaveProperty('fuentes')
  })

  it('keeps previous results when a source fails', async () => {
    await eleccionesComando({ extraer, fuentes: [ORIGEN] })
    const ruta = '/elecciones/2019-nacional-paso/resultados/presidente'
    const previo = almacen.get(ruta)

    const { importaciones } = await eleccionesComando({
      fuentes: [ORIGEN],
      extraer: async () => {
        throw new Error('DINE down')
      },
    })
    expect(importaciones[0].error).toBe('DINE down')
    expect(almacen.get(ruta)).toBe(previo)
    expect(
      almacen.get('/elecciones/2019-nacional-paso').resultados,
    ).toHaveLength(1)
  })

  it('rejects a source with unexpected cargos', async () => {
    const { importaciones } = await eleccionesComando({
      extraer,
      fuentes: [{ ...ORIGEN, gobernaciones: [] }],
    })
    expect(importaciones[0].error).toMatch(/Unexpected cargos/)
  })

  it('never overwrites one count with another', () => {
    const definitivo = rutaResultados(
      '2023-nacional-general',
      'presidente',
      'definitivo',
    )
    expect(definitivo).toBe(
      '/elecciones/2023-nacional-general/resultados/presidente/definitivo',
    )
    const ruta = rutaResultados('2023-nacional-general', 'presidente')
    almacen.set(ruta, { recuento: 'definitivo' })
    const sobre = {
      eleccionId: '2023-nacional-general',
      cargo: 'presidente',
      recuento: 'provisorio',
    }
    expect(() =>
      rutasResultados({ provincias: sobre, departamentos: sobre }),
    ).toThrow(/cannot take provisorio/)
  })
})
