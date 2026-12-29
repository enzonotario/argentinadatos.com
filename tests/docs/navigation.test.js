import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { documentedOperations } from '../../docs/shared/documentedOperations.ts'
import {
  buildNavigation,
  flattenNavigation,
} from '../../docs/shared/navigation.ts'
import {
  indexOperations,
  listOperations,
  sliceIntroSpec,
  sliceOperationSpec,
} from '../../docs/shared/openapi/sliceSpec.ts'
import { operationRoute } from '../../docs/shared/site.ts'
import {
  buildSitemap,
  filterDocumentedSpec,
} from '../../docs/shared/static/artifacts.ts'

const spec = JSON.parse(
  readFileSync(join(process.cwd(), 'docs/public/openapi.json'), 'utf8'),
)
const index = indexOperations(spec)
const allowed = new Set(documentedOperations)
const undocumented = [...index.keys()].filter(id => !allowed.has(id))
const result = buildNavigation(spec)

function collectRefs(node, refs = new Set()) {
  if (!node || typeof node !== 'object') return refs
  if (Array.isArray(node)) {
    for (const child of node) collectRefs(child, refs)
    return refs
  }
  for (const [key, value] of Object.entries(node)) {
    if ((key === '$ref' || key === '$dynamicRef') && typeof value === 'string')
      refs.add(value)
    else collectRefs(value, refs)
  }
  return refs
}

function resolves(root, ref) {
  if (!ref.startsWith('#/')) return false
  let node = root
  for (const raw of ref.slice(2).split('/')) {
    const segment = decodeURIComponent(raw)
      .replace(/~1/g, '/')
      .replace(/~0/g, '~')
    if (!node || typeof node !== 'object' || !Object.hasOwn(node, segment))
      return false
    node = node[segment]
  }
  return node !== undefined
}

describe('docs navigation', () => {
  it('only allowlists operations that exist in the spec', () => {
    expect(allowed.size).toBe(documentedOperations.length)
    expect(documentedOperations.filter(id => !index.has(id))).toEqual([])
    expect(result.unknown).toEqual([])
  })

  it('places every allowlisted operation exactly once in the sidebar', () => {
    const pages = flattenNavigation(result.navigation.groups)
    const counts = new Map()
    for (const page of pages) {
      counts.set(page.operationId, (counts.get(page.operationId) ?? 0) + 1)
      expect(page.to).toBe(operationRoute(page.operationId))
    }
    for (const id of documentedOperations) expect(counts.get(id), id).toBe(1)
    expect(pages).toHaveLength(documentedOperations.length)
    expect(result.unmatched).toEqual([])
    expect(result.missing).toEqual([])
  })

  it('keeps undocumented operations out of the sidebar and llms spec', () => {
    expect(undocumented.length).toBeGreaterThan(0)
    expect(new Set(result.undocumented)).toEqual(new Set(undocumented))

    const sidebar = JSON.stringify(result.navigation)
    const filtered = filterDocumentedSpec(spec)
    const filteredIds = listOperations(filtered).map(e => e.operationId)
    expect(new Set(filteredIds)).toEqual(allowed)
    expect(filteredIds).toHaveLength(documentedOperations.length)

    for (const id of undocumented) {
      expect(sidebar).not.toContain(`"${id}"`)
      expect(filteredIds).not.toContain(id)
    }
    // Filtering must not touch the full spec served at /openapi.json.
    expect(listOperations(spec)).toHaveLength(index.size)
  })

  it('builds a sitemap of unique canonical URLs', () => {
    const routes = ['/', '/docs', ...documentedOperations.map(operationRoute)]
    const urls = [
      ...buildSitemap([...routes, '/']).matchAll(/<loc>(.*?)<\/loc>/g),
    ].map(match => match[1])
    expect(urls).toHaveLength(routes.length)
    expect(new Set(urls).size).toBe(urls.length)
    expect(urls).toContain('https://argentinadatos.com/docs/')
    expect(urls.some(url => url.endsWith('.html'))).toBe(false)
  })
})

describe('docs spec slices', () => {
  it('resolve every $ref of each documented operation', () => {
    let total = 0
    for (const id of documentedOperations) {
      const slice = sliceOperationSpec(spec, id, index)
      expect(listOperations(slice).map(e => e.operationId)).toEqual([id])
      const refs = collectRefs(slice)
      total += refs.size
      const missing = [...refs].filter(ref => !resolves(slice, ref))
      expect(missing, id).toEqual([])
    }
    expect(total).toBeGreaterThan(0)
  })

  it('resolve every $ref of the introduction', () => {
    const intro = sliceIntroSpec(spec)
    const missing = [...collectRefs(intro)].filter(ref => !resolves(intro, ref))
    expect(missing).toEqual([])
  })
})
