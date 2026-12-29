import { readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'
import { beforeAll, describe, expect, it } from 'vitest'
import { documentedOperations } from '../../docs/shared/documentedOperations.ts'
import {
  buildNavigation,
  flattenNavigation,
} from '../../docs/shared/navigation.ts'
import { listOperations } from '../../docs/shared/openapi/sliceSpec.ts'
import {
  buildSearchIndex,
  collectResponseFields,
} from '../../docs/shared/search/build.ts'
import {
  createSearchEngine,
  highlight,
} from '../../docs/shared/search/engine.ts'
import { tokenize } from '../../docs/shared/search/normalize.ts'
import { synonyms } from '../../docs/shared/search/synonyms.ts'
import { operationRoute } from '../../docs/shared/site.ts'

const docsDir = join(process.cwd(), 'docs')
const spec = JSON.parse(
  readFileSync(join(docsDir, 'public/openapi.json'), 'utf8'),
)
const slugs = readdirSync(join(docsDir, 'content'))
  .filter(file => file.endsWith('.md'))
  .map(file => file.slice(0, -3))
  .sort()

let pages
let index
let engine

const idOf = hit => hit.document.operationId ?? hit.document.to
const top = (query, n = 3) => engine.search(query, n).map(idOf)

beforeAll(async () => {
  const require = createRequire(join(docsDir, 'package.json'))
  const mdcDir = join(require.resolve('@nuxtjs/mdc/config'), '..')
  const { parseMarkdown } = await import(
    pathToFileURL(join(mdcDir, 'runtime/index.js')).href
  )
  pages = await Promise.all(
    slugs.map(async slug => {
      const source = readFileSync(
        join(docsDir, 'content', `${slug}.md`),
        'utf8',
      )
      const parsed = await parseMarkdown(source, { toc: false })
      return {
        slug,
        title: parsed.data.title,
        description: parsed.data.description,
        body: parsed.body,
      }
    }),
  )
  index = buildSearchIndex(spec, pages)
  engine = createSearchEngine(index)
})

const relevance = [
  ['dolar', 'get-cotizaciones-dolares'],
  ['dólares', 'get-cotizaciones-dolares'],
  ['inflacion', 'get-finanzas-indices-inflacion'],
  ['infalcion', 'get-finanzas-indices-inflacion'],
  ['inflacion interanual', 'get-finanzas-indices-inflacion-interanual'],
  ['feriado', 'get-feriados'],
  ['feriados bancarios', 'get-feriados-bancarios'],
  ['plazo fijo', 'get-finanzas-tasas-plazo-fijo'],
  ['riesgo pais', 'get-finanzas-indices-riesgo-pais'],
  ['riesgo país actual', 'get-finanzas-indices-riesgo-pais-actual'],
  ['uva', 'get-finanzas-indices-uva'],
  ['hipotec', 'get-finanzas-creditos-hipotecarios-uva'],
  ['senado/actas', 'get-senado-actas'],
  ['/v1/geo/provincias', 'get-geo-provincias'],
  ['mercadoDinero', 'get-finanzas-fci-mercado-dinero-fecha'],
  ['tnaClientes', 'get-finanzas-tasas-plazo-fijo'],
  ['relacion_cuota_ingreso', 'get-finanzas-creditos-hipotecarios-uva'],
  ['coparticipacion', 'get-finanzas-provincias-ejecucion-anio'],
  ['aperturaId', 'get-finanzas-indices-sipm-aperturas-aperturaid'],
  ['paisId', 'get-comercio-exterior-pais-rubros'],
  ['solidario', 'get-cotizaciones-dolares-casa'],
  ['torcuato', 'get-politica-indices-confianza-gobierno'],
  ['rotiseria', 'get-consumo-autoservicios-mayoristas-ventas'],
  ['voii', 'get-finanzas-tasas-plazo-fijo'],
  ['renabap', 'get-geo-barrios-populares'],
  ['presidentes', 'get-presidentes'],
  ['presidente', 'get-presidentes'],
  ['encuestas', 'get-elecciones-id-encuestas'],
  ['pronostico', 'get-clima-pronostico'],
  ['senadores', 'get-senado-senadores'],
  ['diputado', 'get-diputados-diputados'],
  ['viajes nacionales ano', 'get-senado-viajes-nacionales-año'],
  ['prestamos personales', 'get-finanzas-creditos-prestamos-personales'],
  ['cauciones', 'get-finanzas-cauciones-ars'],
  ['pobreza', 'get-eph-pobreza'],
  ['holidays', 'get-feriados'],
  ['mep', 'get-cotizaciones-dolares-casa'],
  ['ccl', 'get-cotizaciones-dolares-casa'],
  ['embi', 'get-finanzas-indices-riesgo-pais'],
  ['cafci', 'get-finanzas-fci-mercado-historico'],
  ['desempleo', 'get-eph-mercado-trabajo'],
  ['privacidad', '/docs/privacidad'],
  ['sponsors', '/docs/sponsors'],
]

describe('docs search relevance', () => {
  it.each(relevance)('"%s" finds %s in the top 3', (query, expected) => {
    expect(top(query)).toContain(expected)
  })

  it('ranks an exact title first', () => {
    expect(top('Feriados', 1)).toEqual(['get-feriados'])
    expect(top('plazo fijo', 1)).toEqual(['get-finanzas-tasas-plazo-fijo'])
  })

  it.each(['tasas', 'tasa'])(
    '"%s" ranks the Tasas endpoints before camelCase compounds',
    query => {
      const results = top(query, 30)
      expect(results[0]).toMatch(/^get-finanzas-tasas-plazo-fijo/)
      const tasas = documentedOperations.filter(id =>
        id.startsWith('get-finanzas-tasas-'),
      )
      expect(new Set(results.slice(0, tasas.length))).toEqual(new Set(tasas))
      expect(results).toContain('get-finanzas-fci-comparatasas')
    },
  )

  it('keeps a fully typed camelCase compound as a whole match', () => {
    expect(top('ComparaTasas', 1)).toEqual(['get-finanzas-fci-comparatasas'])
  })

  it('requires every term and falls back to any term', () => {
    expect(top('senado actas', 1)).toEqual(['get-senado-actas'])
    expect(top('feriados zzqxwv')).toContain('get-feriados')
    expect(engine.search('zzqxwv')).toEqual([])
    expect(engine.search('   ')).toEqual([])
  })

  it('does not apply fuzzy matching to short terms', () => {
    expect(top('uvx', 10)).not.toContain('get-finanzas-indices-uva')
  })

  it('explains matches found outside the title and path', () => {
    const [hit] = engine.search('tnaClientes', 1)
    expect(hit.context.label).toBe('Campo de respuesta')
    const text = hit.context.segments.map(segment => segment.text).join('')
    expect(text).toMatch(/^tnaClientes — Tasa Nominal Anual/)
    expect(hit.context.segments.some(segment => segment.match)).toBe(true)

    expect(engine.search('torcuato', 1)[0].context.label).toBe('Descripción')
    expect(engine.search('voii', 1)[0].context.label).toBe('Fuente de datos')
    expect(engine.search('solidario', 1)[0].context.label).toBe('Parámetro')
    expect(engine.search('feriados', 1)[0].context).toBeUndefined()
  })

  it('offers suggestions for an empty query', () => {
    expect(engine.suggestions().length).toBeGreaterThan(4)
  })
})

describe('docs search normalization', () => {
  it('folds accents, case and ñ', () => {
    expect(tokenize('Dólar')).toEqual(tokenize('dolar'))
    expect(tokenize('AÑO')).toEqual(tokenize('ano'))
    expect(tokenize('Inflación')).toEqual(tokenize('inflacion'))
  })

  it('splits identifiers and paths', () => {
    expect(tokenize('plazoFijo')).toEqual(tokenize('plazo fijo'))
    expect(tokenize('riesgo-pais')).toEqual(tokenize('riesgo pais'))
    expect(tokenize('plazo_fijo')).toEqual(tokenize('plazo fijo'))
    expect(tokenize('/finanzas/tasas')).toEqual(tokenize('finanzas tasas'))
  })

  it('folds plurals and drops stop words', () => {
    expect(tokenize('dolares')).toEqual(tokenize('dólar'))
    expect(tokenize('feriados')).toEqual(tokenize('feriado'))
    expect(tokenize('elecciones')).toEqual(tokenize('elección'))
    expect(tokenize('la inflación de los precios')).toEqual(
      tokenize('inflacion precios'),
    )
  })

  it('highlights without altering the text', () => {
    const text = '<b>Dólar</b> blue'
    const segments = highlight(text, new Set(tokenize('dolar')))
    expect(segments.map(segment => segment.text).join('')).toBe(text)
    expect(segments.filter(segment => segment.match).map(s => s.text)).toEqual([
      'Dólar',
    ])
  })
})

describe('docs search index', () => {
  it('indexes only documented operations', () => {
    const indexed = index.documents
      .filter(document => document.kind === 'operation')
      .map(document => document.operationId)
    expect(new Set(indexed)).toEqual(new Set(documentedOperations))
    const undocumented = listOperations(spec)
      .map(entry => entry.operationId)
      .filter(id => !documentedOperations.includes(id))
    expect(undocumented.length).toBeGreaterThan(0)
    for (const id of undocumented) expect(indexed).not.toContain(id)
  })

  it('links every document to an actual route and rendered anchor', () => {
    const routes = new Set([
      '/docs',
      '/docs/sponsors',
      ...slugs.map(slug => `/docs/${slug}`),
      ...flattenNavigation(buildNavigation(spec).navigation.groups).map(page =>
        operationRoute(page.operationId),
      ),
    ])
    const anchors = new Map(
      pages.map(page => [
        `/docs/${page.slug}`,
        new Set(page.body.children.map(node => node.props?.id).filter(Boolean)),
      ]),
    )
    for (const document of index.documents) {
      const [path, hash] = document.to.split('#')
      expect(routes.has(path), document.to).toBe(true)
      if (hash) expect(anchors.get(path)?.has(hash), document.to).toBe(true)
    }
    const urls = index.documents.map(document => document.to)
    expect(new Set(urls).size).toBe(urls.length)
    expect(urls).toContain('/docs')
    expect(urls).toContain('/docs/sponsors')
    expect(urls).toContain('/docs/about#qué-ofrecemos')
  })

  it('skips error responses and example values', () => {
    for (const document of index.documents) {
      if (document.kind !== 'operation') continue
      const names = (document.fields ?? []).map(([name]) => name)
      expect(names, document.operationId).not.toContain('hint')
    }
    expect(JSON.stringify(index)).not.toContain(
      'Banco de la Nación Argentina","tnaClientes',
    )
    expect(engine.search('Inamovible')).toEqual([])
  })

  it('resolves composed schemas and stops on cyclic refs', () => {
    const cyclic = {
      openapi: '3.1.0',
      info: { title: 't', version: '1' },
      paths: {},
      components: {
        schemas: {
          Node: {
            type: 'object',
            properties: {
              children: {
                type: 'array',
                items: { $ref: '#/components/schemas/Node' },
              },
              self: { $ref: '#/components/schemas/Loop' },
            },
            allOf: [
              { $ref: '#/components/schemas/Node' },
              { properties: { extra: {} } },
            ],
            oneOf: [{ properties: { one: { type: 'string' } } }],
            anyOf: [{ properties: { any: { type: 'string' } } }],
          },
          Loop: { $ref: '#/components/schemas/Loop' },
        },
      },
    }
    const operation = {
      responses: {
        200: {
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/Node' },
            },
          },
        },
        404: {
          content: {
            'application/json': { schema: { properties: { failure: {} } } },
          },
        },
      },
    }
    expect(
      collectResponseFields(cyclic, operation)
        .map(([name]) => name)
        .sort(),
    ).toEqual(['any', 'children', 'extra', 'one', 'self'])
  })

  it('only maps synonyms to terms present in the spec', () => {
    const vocabulary = new Set(
      index.documents
        .filter(document => document.kind === 'operation')
        .flatMap(document => tokenize(JSON.stringify(document))),
    )
    for (const entry of synonyms) {
      for (const target of entry.to) {
        for (const term of tokenize(target))
          expect(vocabulary.has(term), target).toBe(true)
      }
    }
  })

  it('stays under 150 KB gzipped', () => {
    expect(gzipSync(JSON.stringify(index)).length).toBeLessThan(150 * 1024)
  })
})
