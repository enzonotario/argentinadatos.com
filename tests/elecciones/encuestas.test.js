import fs from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import encuestasComando from '@/elecciones/encuestas.comando.js'
import { extraerWikipedia } from '@/elecciones/extraccion/extraerWikipedia.js'
import {
  construirEleccion,
  registroElecciones,
} from '@/elecciones/normalizacion/construirElecciones.js'
import {
  parsearEncuestas,
  parsearFechasCampo,
  parsearMuestra,
} from '@/elecciones/parseo/parsearEncuestas.js'
import {
  expandirTabla,
  parsearTablaWiki,
} from '@/elecciones/parseo/parsearTablaWiki.js'

const almacen = vi.hoisted(() => new Map())

vi.mock('@/utils/rutas.js', () => ({
  escribirRuta: vi.fn((ruta, contenido) => {
    almacen.set(ruta, contenido)
    return JSON.stringify(contenido)
  }),
  existeRuta: ruta => almacen.has(ruta),
  leerRuta: ruta => almacen.get(ruta) ?? null,
}))

const WIKITEXTO = fs.readFileSync(
  new URL('./fixtures/encuestas.wikitext', import.meta.url),
  'utf8',
)
const HOY = '2026-12-29'
const RUTA = '/elecciones/2027-nacional-general/encuestas'

function parsear(texto = WIKITEXTO) {
  const resultado = parsearEncuestas(texto, { hoy: HOY })
  const porId = new Map(resultado.encuestas.map(item => [item.id, item]))
  return { ...resultado, porId }
}

function articulo(wikitexto = WIKITEXTO, revision = 123) {
  return async titulo => ({
    titulo,
    revision,
    wikitexto,
    secciones: [{ line: 'Opinion polls' }],
  })
}

describe('wiki tables', () => {
  it('expands rowspan and colspan', () => {
    const grilla = expandirTabla(
      parsearTablaWiki('{|\n| rowspan=2 |a\n| colspan="2" |b\n|-\n|c||d\n|}'),
    )
    expect(grilla.map(fila => fila.map(celda => celda.contenido))).toEqual([
      ['a', 'b', 'b'],
      ['a', 'c', 'd'],
    ])
  })
})

describe('poll parser', () => {
  it('reads fieldwork dates in their usual formats', () => {
    const casos = {
      '2–11 Dec 2026': ['2026-12-02', '2026-12-11'],
      '28 Oct–6 Nov 2026': ['2026-10-28', '2026-11-06'],
      '8-31 Jul 2026': ['2026-07-08', '2026-07-31'],
      '11 Jan 2026': ['2026-01-11', '2026-01-11'],
      'Feb 2026': ['2026-02-01', '2026-02-28'],
      '28 Dec–3 Jan 2026': ['2025-12-28', '2026-01-03'],
    }
    for (const [texto, [desde, hasta]] of Object.entries(casos)) {
      expect(parsearFechasCampo(texto)).toEqual({ desde, hasta })
    }
    expect(() => parsearFechasCampo('30–31 Feb 2026')).toThrow(/invalid date/)
    expect(() => parsearFechasCampo('11–2 Dec 2026')).toThrow(/after end/)
    expect(() => parsearFechasCampo('soon')).toThrow()
  })

  it('reads samples and survey modes', () => {
    expect(parsearMuestra('2,143')).toEqual({ muestra: 2143, modalidad: null })
    expect(parsearMuestra('1.550')).toEqual({ muestra: 1550, modalidad: null })
    expect(parsearMuestra('1,286 <small>(online)</small>')).toEqual({
      muestra: 1286,
      modalidad: 'en línea',
    })
    expect(parsearMuestra('–')).toEqual({ muestra: null, modalidad: null })
  })

  it('builds polls from every table, newest first', () => {
    const { encuestas, informe, porId } = parsear()
    expect(informe.omitidas).toEqual([])
    expect(informe.eventos).toHaveLength(1)
    expect(encuestas.map(item => item.id)).toEqual([
      'equipo-mide-2026-12-11-candidato-1',
      'rdt-consultores-2026-11-06-candidato-1',
      'qsocial-2026-07-31-candidato-1',
      'qsocial-2026-07-31-candidato-2',
      'consultora-mensual-2026-06-30-candidato-1',
      'opina-argentina-2026-01-11-espacio-1',
      'opina-argentina-2025-07-02-candidato-1',
      'opina-argentina-2025-06-05-candidato-1',
    ])

    const mide = porId.get('equipo-mide-2026-12-11-candidato-1')
    expect(mide).toMatchObject({
      pregunta: 'candidato',
      escenario: 1,
      desde: '2026-12-02',
      hasta: '2026-12-11',
      encuestadora: 'Equipo Mide',
      muestra: 2143,
      modalidad: null,
      url: 'https://example.com/mide',
      otros: 12,
      blancoOIndeciso: 4,
    })
    expect(mide.resultados[0]).toEqual({
      id: 'javier-milei',
      nombre: 'Javier Milei',
      espacio: 'La Libertad Avanza',
      porcentaje: 32,
    })
    expect(mide.resultados[1].espacio).toBe('Fuerza Patria')
    expect(
      mide.resultados.filter(item => item.inhabilitado).map(item => item.id),
    ).toEqual(['cristina-fernandez-de-kirchner', 'guillermo-moreno'])
    expect(mide.otrosDetalle).toEqual([
      {
        nombre: 'Patricia Bullrich',
        espacio: 'La Libertad Avanza',
        porcentaje: 4.9,
      },
      { nombre: 'Jorge Brito', espacio: 'PRO', porcentaje: 1 },
    ])
  })

  it('omits options that were not asked', () => {
    const rdt = parsear().porId.get('rdt-consultores-2026-11-06-candidato-1')
    expect(rdt.resultados.map(item => [item.id, item.porcentaje])).toEqual([
      ['javier-milei', 20],
      ['axel-kicillof', 30],
    ])
    expect(rdt.blancoOIndeciso).toBeNull()
    expect(rdt.modalidad).toBe('en línea')
  })

  it('keeps rowspan scenarios as separate entries of the same poll', () => {
    const { porId } = parsear()
    const uno = porId.get('qsocial-2026-07-31-candidato-1')
    const dos = porId.get('qsocial-2026-07-31-candidato-2')
    expect(dos).toMatchObject({
      escenario: 2,
      desde: '2026-07-08',
      muestra: 1550,
      url: uno.url,
      otros: null,
    })
    expect(uno.resultados[1].id).toBe('axel-kicillof')
    expect(dos.resultados[1].id).toBe('sergio-massa')
  })

  it('derives columns per table and reads citation links', () => {
    const { porId } = parsear()
    const opina = porId.get('opina-argentina-2025-07-02-candidato-1')
    expect(opina.resultados[0]).toMatchObject({
      id: 'facundo-manes',
      espacio: 'UCR',
      porcentaje: 32,
    })
    expect(opina.blancoOIndeciso).toBe(10)
    expect(opina.url).toBe('https://example.com/opina')
    expect(porId.get('opina-argentina-2025-06-05-candidato-1').url).toBe(
      'https://example.com/opina',
    )
  })

  it('maps coalition logos to Spanish names', () => {
    const espacio = parsear().porId.get('opina-argentina-2026-01-11-espacio-1')
    expect(espacio.resultados).toEqual([
      {
        id: 'la-libertad-avanza',
        nombre: 'La Libertad Avanza',
        espacio: 'La Libertad Avanza',
        porcentaje: 44,
      },
      {
        id: 'fuerza-patria',
        nombre: 'Fuerza Patria',
        espacio: 'Fuerza Patria',
        porcentaje: 35,
      },
    ])
  })

  it('reports lead mismatches and accepts leaders inside others', () => {
    expect(parsear().informe.ventajas).toEqual([
      {
        id: 'consultora-mensual-2026-06-30-candidato-1',
        publicada: '12',
        calculada: 10,
      },
    ])
  })

  it.each([
    ['|44', '|144', /out of range/],
    ['|44', '|60', /add up to/],
    ['|44', '|n/d', /unrecognized percentage/],
    ['|11 Jan 2026', '|11 Jan 2027', /future/],
    ['|11 Jan 2026', '|31 Feb 2026', /invalid date/],
    [
      'https://example.com/opina26',
      'ftp://example.com/opina26',
      /unsupported url/,
    ],
  ])('skips invalid rows (%s -> %s)', (antes, despues, motivo) => {
    const { encuestas, informe } = parsear(WIKITEXTO.replace(antes, despues))
    expect(encuestas).toHaveLength(7)
    expect(informe.omitidas).toHaveLength(1)
    expect(informe.omitidas[0].motivo).toMatch(motivo)
  })

  it('fails on unknown coalition columns', () => {
    expect(() =>
      parsear(WIKITEXTO.replace('link=Homeland Force', 'link=Unknown Party')),
    ).toThrow(/Unknown poll column/)
  })
})

describe('encuestas command', () => {
  beforeEach(() => {
    almacen.clear()
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => vi.restoreAllMocks())

  it('publishes only the polls file with its revision', async () => {
    await encuestasComando({ extraer: articulo(), ahora: new Date(HOY) })
    expect([...almacen.keys()]).toEqual([RUTA])
    expect(almacen.get(RUTA)).toMatchObject({
      eleccionId: '2027-nacional-general',
      fuente: {
        nombre: 'Wikipedia — 2027 Argentine general election',
        url: 'https://en.wikipedia.org/w/index.php?title=2027_Argentine_general_election&oldid=123',
        revision: 123,
        consultado: HOY,
      },
      licencia: 'CC-BY-SA-4.0',
      actualizado: HOY,
    })
  })

  it('keeps the published file when polls drop or the source fails', async () => {
    await encuestasComando({ extraer: articulo(), ahora: new Date(HOY) })
    const previo = almacen.get(RUTA)

    const sin2025 = WIKITEXTO.replace(/===== 2025 =====[\s\S]*?\|\}/, '')
    const [caida] = await encuestasComando({
      extraer: articulo(sin2025, 124),
      ahora: new Date(HOY),
    })
    expect(caida.error).toMatch(/Only 6 polls/)

    const [vacio] = await encuestasComando({
      extraer: articulo('== Opinion polls ==\n', 125),
      ahora: new Date(HOY),
    })
    expect(vacio.error).toMatch(/No polls/)

    const [falla] = await encuestasComando({
      extraer: async () => {
        throw new Error('Wikipedia down')
      },
    })
    expect(falla.error).toBe('Wikipedia down')
    expect(almacen.get(RUTA)).toBe(previo)
  })

  it('links the polls route from the registry', () => {
    const registros = registroElecciones().map(item => construirEleccion(item))
    const conEncuestas = registros.filter(item => 'encuestas' in item)
    expect(conEncuestas.map(item => [item.id, item.encuestas])).toEqual([
      ['2027-nacional-general', `/v1${RUTA}`],
    ])
  })

  it('fetches wikitext with a generic user agent', async () => {
    const obtener = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        parse: {
          title: '2027 Argentine general election',
          revid: 9,
          wikitext: { '*': 'texto' },
          sections: [],
        },
      }),
    }))
    const resultado = await extraerWikipedia(
      '2027 Argentine general election',
      {
        obtener,
      },
    )
    expect(resultado).toMatchObject({ revision: 9, wikitexto: 'texto' })
    const [url, opciones] = obtener.mock.calls[0]
    expect(url).toContain('page=2027%20Argentine%20general%20election')
    expect(opciones.headers['User-Agent']).not.toMatch(/@/)
  })
})
