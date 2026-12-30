import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { documentedOperations } from '../../docs/shared/documentedOperations.ts'
import {
  buildExplorerCategories,
  categoryIcons,
  FALLBACK_CATEGORY_ICON,
  filterExplorerCategories,
  sectionsForSubcategory,
  totalEndpoints,
} from '../../docs/shared/endpointExplorer.ts'
import { buildNavigation } from '../../docs/shared/navigation.ts'

const spec = JSON.parse(
  readFileSync(join(process.cwd(), 'docs/public/openapi.json'), 'utf8'),
)
const categories = buildExplorerCategories(
  buildNavigation(spec).navigation.groups,
)

function entriesOf(list) {
  return list.flatMap(category =>
    category.sections.flatMap(section => section.entries),
  )
}

function operationIds(list) {
  return entriesOf(list)
    .filter(entry => entry.type === 'operation')
    .map(entry => entry.operationId)
}

function find(title) {
  return categories.find(category => category.title === title)
}

function operation(operationId, title, path) {
  return { type: 'operation', operationId, method: 'GET', path, title }
}

const sample = buildExplorerCategories([
  {
    type: 'group',
    title: 'Política',
    items: [
      operation('direct', 'Directo', '/v1/politica'),
      {
        type: 'group',
        title: '',
        items: [
          operation('indented', 'Indentado', '/v1/otro'),
          {
            type: 'group',
            title: 'Cámara',
            items: [
              operation('chamber', 'Miembros', '/v1/miembros'),
              {
                type: 'group',
                title: 'Viajes',
                items: [operation('trip', 'Destinos', '/v1/destinos')],
              },
            ],
          },
        ],
      },
    ],
  },
])

describe('endpoint explorer', () => {
  it('includes every documented operation exactly once', () => {
    const ids = operationIds(categories)
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(ids)).toEqual(new Set(documentedOperations))
  })

  it('adds up counts across sections, subcategories and categories', () => {
    expect(totalEndpoints(categories)).toBe(documentedOperations.length)
    for (const category of categories) {
      const ids = operationIds([category])
      expect(category.count, category.title).toBe(ids.length)
      for (const sub of category.subcategories) {
        const sections = sectionsForSubcategory(category, sub.title)
        const count = sections.reduce((sum, section) => sum + section.count, 0)
        expect(sub.count, sub.title).toBe(count)
      }
    }
    expect(sample[0].count).toBe(4)
    expect(sample[0].subcategories).toEqual([{ title: 'Cámara', count: 2 }])
  })

  it('flattens untitled groups and keeps nested subcategories', () => {
    expect(sample[0].sections.map(section => section.path)).toEqual([
      [],
      ['Cámara'],
      ['Cámara', 'Viajes'],
    ])
    expect(find('Eventos').subcategories).toEqual([])
    const paths = find('Congreso').sections.map(section =>
      section.path.join('/'),
    )
    expect(paths).toContain('Senado/Viajes')
    expect(
      sectionsForSubcategory(find('Congreso'), 'Senado').every(
        section => section.path[0] === 'Senado',
      ),
    ).toBe(true)
  })

  it('keeps external links without counting them as endpoints', () => {
    const current = find('Cotización actual')
    expect(current.count).toBe(0)
    expect(entriesOf([current])).toEqual([
      expect.objectContaining({ type: 'link', to: 'https://dolarapi.com/' }),
    ])
  })

  it('filters ignoring case and accents', () => {
    expect(operationIds(filterExplorerCategories(sample, 'CAMARA'))).toEqual([
      'chamber',
      'trip',
    ])
    expect(operationIds(filterExplorerCategories(sample, 'politica'))).toEqual(
      operationIds(sample),
    )
  })

  it('matches category and subcategory names', () => {
    const congreso = filterExplorerCategories(categories, 'congreso')
    expect(operationIds(congreso)).toEqual(
      expect.arrayContaining(operationIds([find('Congreso')])),
    )
    expect(operationIds(filterExplorerCategories(sample, 'viajes'))).toEqual([
      'trip',
    ])
  })

  it('requires every word to match title, path or group', () => {
    expect(
      operationIds(filterExplorerCategories(sample, 'camara destinos')),
    ).toEqual(['trip'])
    expect(operationIds(filterExplorerCategories(sample, '/v1/otro'))).toEqual([
      'indented',
    ])
    expect(filterExplorerCategories(sample, 'viajes miembros')).toEqual([])
  })

  it('returns no categories when nothing matches', () => {
    expect(filterExplorerCategories(categories, 'zzzz-sin-resultados')).toEqual(
      [],
    )
  })

  it('maps categories to icons with a fallback', () => {
    expect(sample[0].icon).toBe(categoryIcons['Política'])
    const [unknown] = buildExplorerCategories([
      { type: 'group', title: 'Nueva', items: [operation('x', 'X', '/x')] },
    ])
    expect(unknown.icon).toBe(FALLBACK_CATEGORY_ICON)
  })
})
