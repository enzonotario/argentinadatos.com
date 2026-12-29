import type { OpenApiOperation, OpenApiSpec } from '../openapi/sliceSpec'
import { documentedOperations } from '../documentedOperations'
import { buildNavigation, flattenNavigation } from '../navigation'
import { indexOperations } from '../openapi/sliceSpec'
import type {
  ContentNode,
  OperationDocument,
  PageDocument,
  SearchContentPage,
  SearchDocument,
  SearchField,
  SearchIndex,
  SearchParameter,
} from './types'

const MAX_DESCRIPTION = 3000
const MAX_FIELD_DESCRIPTION = 400
const MAX_ENUM_VALUES = 100
const MAX_PAGE_CONTENT = 3000

const COMPOSITIONS = ['allOf', 'oneOf', 'anyOf'] as const

export function plainText(markdown: unknown, limit = Infinity): string {
  if (typeof markdown !== 'string' || !markdown) return ''
  const text = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<https?:\/\/[^>]+>/g, ' ')
    .replace(/<\/?[a-z][^>]*>/gi, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
    .replace(/[*`|]+/g, ' ')
    .replace(/(^|\s)_+|_+(\s|$)/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,;:!?)])/g, '$1')
    .trim()
  return truncate(text, limit)
}

function truncate(text: string, limit: number): string {
  if (text.length <= limit) return text
  const cut = text.slice(0, limit)
  const space = cut.lastIndexOf(' ')
  return `${(space > limit / 2 ? cut.slice(0, space) : cut).trimEnd()}…`
}

function resolveRef(spec: OpenApiSpec, ref: unknown): any {
  if (typeof ref !== 'string' || !ref.startsWith('#/')) return undefined
  let node: any = spec
  for (const raw of ref.slice(2).split('/')) {
    let key = raw.replace(/~1/g, '/').replace(/~0/g, '~')
    try {
      key = decodeURIComponent(key)
    } catch {}
    if (!node || typeof node !== 'object' || !Object.hasOwn(node, key))
      return undefined
    node = node[key]
  }
  return node
}

/** Follows a chain of references, giving up on cycles. */
function deref(spec: OpenApiSpec, node: any): any {
  const seen = new Set<string>()
  while (node && typeof node === 'object' && typeof node.$ref === 'string') {
    if (seen.has(node.$ref)) return undefined
    seen.add(node.$ref)
    node = resolveRef(spec, node.$ref)
  }
  return node && typeof node === 'object' ? node : undefined
}

function isProblemDetails(ref: unknown): boolean {
  return typeof ref === 'string' && ref.endsWith('/ProblemDetails')
}

export function collectResponseFields(
  spec: OpenApiSpec,
  operation: OpenApiOperation,
): SearchField[] {
  const fields = new Map<string, string>()
  // Each schema is walked once per operation, which also ends reference cycles.
  const visited = new Set<object>()

  function describe(schema: any): string {
    const own = plainText(schema?.description, MAX_FIELD_DESCRIPTION)
    if (own) return own
    const target = deref(spec, schema)
    return target && target !== schema
      ? plainText(target.description, MAX_FIELD_DESCRIPTION)
      : ''
  }

  function walk(schema: any) {
    if (!schema || typeof schema !== 'object' || visited.has(schema)) return
    visited.add(schema)

    if (typeof schema.$ref === 'string' && !isProblemDetails(schema.$ref))
      walk(resolveRef(spec, schema.$ref))

    for (const key of COMPOSITIONS) {
      if (Array.isArray(schema[key])) schema[key].forEach(walk)
    }

    if (Array.isArray(schema.items)) schema.items.forEach(walk)
    else walk(schema.items)
    if (Array.isArray(schema.prefixItems)) schema.prefixItems.forEach(walk)
    walk(schema.additionalProperties)

    if (schema.properties && typeof schema.properties === 'object') {
      for (const [name, property] of Object.entries<any>(schema.properties)) {
        const description = describe(property)
        if (!fields.get(name)) fields.set(name, description)
        walk(property)
      }
    }
  }

  for (const [status, raw] of Object.entries<any>(operation.responses ?? {})) {
    if (!/^2(\d\d|xx)$/i.test(status) || isProblemDetails(raw?.$ref)) continue
    const response = deref(spec, raw)
    for (const [type, media] of Object.entries<any>(response?.content ?? {})) {
      if (type.includes('problem+json')) continue
      walk(media?.schema)
    }
  }

  return [...fields].map(([name, description]) =>
    description ? [name, description] : [name],
  )
}

function collectEnum(spec: OpenApiSpec, schema: any): string[] {
  const values = new Set<string>()
  const visited = new Set<object>()
  function walk(node: any) {
    if (!node || typeof node !== 'object' || visited.has(node)) return
    visited.add(node)
    if (typeof node.$ref === 'string') walk(resolveRef(spec, node.$ref))
    for (const key of COMPOSITIONS) {
      if (Array.isArray(node[key])) node[key].forEach(walk)
    }
    walk(node.items)
    if (Array.isArray(node.enum)) {
      for (const value of node.enum) {
        if (typeof value === 'string' || typeof value === 'number')
          values.add(String(value))
      }
    }
  }
  walk(schema)
  return [...values].slice(0, MAX_ENUM_VALUES)
}

function collectParameters(
  spec: OpenApiSpec,
  path: string,
  operation: OpenApiOperation,
): SearchParameter[] {
  const byKey = new Map<string, any>()
  const all = [
    ...(spec.paths[path]?.parameters ?? []),
    ...(operation.parameters ?? []),
  ]
  for (const raw of all) {
    const parameter = deref(spec, raw)
    if (parameter?.name)
      byKey.set(`${parameter.in}:${parameter.name}`, parameter)
  }

  return [...byKey.values()].map(parameter => {
    const schema = parameter.schema
    const own = plainText(parameter.description, MAX_FIELD_DESCRIPTION)
    const inner = plainText(
      deref(spec, schema)?.description,
      MAX_FIELD_DESCRIPTION,
    )
    const description = truncate(
      own && inner && !own.includes(inner)
        ? `${own}. ${inner}`.replace('.. ', '. ')
        : own || inner,
      MAX_FIELD_DESCRIPTION,
    )
    const values = collectEnum(spec, schema)
    const name = String(parameter.name)
    if (values.length) return [name, description, values]
    return description ? [name, description] : [name]
  })
}

function unique<T>(values: Iterable<T>): T[] {
  return [...new Set(values)].filter(Boolean)
}

export function buildOperationDocuments(
  spec: OpenApiSpec,
  allowlist: readonly string[] = documentedOperations,
): OperationDocument[] {
  const operations = indexOperations(spec)
  const { navigation } = buildNavigation(spec, allowlist)

  return flattenNavigation(navigation.groups).map(page => {
    const entry = operations.get(page.operationId!)!
    const { operation, operationId, path } = entry
    const title = operation.summary || page.title
    const document: OperationDocument = {
      kind: 'operation',
      to: page.to,
      title,
      method: page.method!,
      path,
      operationId,
      group: page.group,
      tags: unique(operation.tags ?? []),
    }
    if (page.title !== title) document.sidebar = page.title

    const description = plainText(operation.description, MAX_DESCRIPTION)
    if (description) document.description = description

    const params = collectParameters(spec, path, operation)
    if (params.length) document.params = params

    const fields = collectResponseFields(spec, operation)
    if (fields.length) document.fields = fields

    const sources = unique(
      (Array.isArray(operation['x-data-source'])
        ? operation['x-data-source']
        : []
      ).map(source => plainText(source)),
    )
    if (sources.length) document.sources = sources

    return document
  })
}

const BLOCK_TAGS = new Set([
  'p',
  'li',
  'ul',
  'ol',
  'div',
  'blockquote',
  'pre',
  'tr',
  'td',
  'th',
  'br',
  'table',
])

function nodeText(node: ContentNode): string {
  if (node.type === 'text') return node.value ?? ''
  if (node.type === 'comment') return ''
  if (node.props?.class === 'header-anchor') return ''
  const text = (node.children ?? []).map(nodeText).join('')
  return node.tag && BLOCK_TAGS.has(node.tag) ? ` ${text} ` : text
}

function cleanText(text: string): string {
  return text
    .replace(/\u200B/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function buildContentDocuments(page: SearchContentPage): PageDocument[] {
  const route = `/docs/${page.slug}`
  const sections: { title: string; to: string; text: string[] }[] = []
  let current = {
    title: page.title,
    to: route,
    text: page.description ? [page.description] : [],
  }
  sections.push(current)

  for (const node of page.body.children ?? []) {
    const level =
      node.type === 'element'
        ? /^h([1-6])$/.exec(node.tag ?? '')?.[1]
        : undefined
    if (!level) {
      current.text.push(nodeText(node))
      continue
    }
    const title = cleanText(nodeText(node))
    if (!title) continue
    const id = typeof node.props?.id === 'string' ? node.props.id : ''
    if (level === '1' && sections.length === 1 && current.to === route) {
      // The page heading opens the page itself.
      if (title !== page.title) current.text.push(title)
      continue
    }
    current = { title, to: id ? `${route}#${id}` : route, text: [] }
    sections.push(current)
  }

  return sections.map((section, index) => {
    const document: PageDocument = {
      kind: 'page',
      to: section.to,
      title: section.title,
      group: index === 0 ? 'Documentación' : page.title,
    }
    const content = truncate(
      cleanText(section.text.join(' ')),
      MAX_PAGE_CONTENT,
    )
    if (content) document.content = content
    return document
  })
}

function staticPages(spec: OpenApiSpec): PageDocument[] {
  return [
    {
      kind: 'page',
      to: '/docs',
      title: 'Introducción',
      group: 'Documentación',
      content: plainText(spec.info?.description, MAX_PAGE_CONTENT),
    },
    {
      kind: 'page',
      to: '/docs/sponsors',
      title: 'Sponsors',
      group: 'Documentación',
      content:
        'Personas y organizaciones que apoyan ArgentinaDatos y cómo colaborar con el proyecto a través de GitHub Sponsors.',
    },
  ]
}

export function buildSearchIndex(
  spec: OpenApiSpec,
  pages: SearchContentPage[] = [],
  allowlist: readonly string[] = documentedOperations,
): SearchIndex {
  const documents: SearchDocument[] = [
    ...buildOperationDocuments(spec, allowlist),
    ...staticPages(spec),
    ...pages.flatMap(buildContentDocuments),
  ]
  return { version: 1, documents }
}
