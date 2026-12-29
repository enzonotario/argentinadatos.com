export const HTTP_METHODS = [
  'get',
  'put',
  'post',
  'delete',
  'options',
  'head',
  'patch',
  'trace',
] as const

export type HttpMethod = (typeof HTTP_METHODS)[number]

export type SecurityRequirement = Record<string, string[]>

export interface OpenApiOperation {
  operationId?: string
  summary?: string
  description?: string
  tags?: string[]
  security?: SecurityRequirement[]
  'x-data-source'?: string[]
  'x-sidebar-title'?: string
  [key: string]: any
}

export interface OpenApiPathItem {
  [key: string]: any
}

export interface OpenApiSpec {
  openapi: string
  info: {
    title: string
    version: string
    description?: string
    [key: string]: any
  }
  servers?: { url: string; description?: string }[]
  security?: SecurityRequirement[]
  paths: Record<string, OpenApiPathItem>
  components?: Record<string, Record<string, any>>
  [key: string]: any
}

export interface OperationEntry {
  operationId: string
  method: HttpMethod
  path: string
  operation: OpenApiOperation
}

const PATH_ITEM_FIELDS = ['summary', 'description', 'servers', 'parameters']
const COMPONENT_REF_PREFIX = '#/components/'

export function listOperations(spec: OpenApiSpec): OperationEntry[] {
  const entries: OperationEntry[] = []
  for (const [path, pathItem] of Object.entries(spec.paths ?? {})) {
    if (!pathItem) continue
    for (const method of HTTP_METHODS) {
      const operation = pathItem[method] as OpenApiOperation | undefined
      if (operation?.operationId) {
        entries.push({
          operationId: operation.operationId,
          method,
          path,
          operation,
        })
      }
    }
  }
  return entries
}

export function indexOperations(
  spec: OpenApiSpec,
): Map<string, OperationEntry> {
  return new Map(listOperations(spec).map(entry => [entry.operationId, entry]))
}

function decodePointerSegment(segment: string): string {
  return decodeURIComponent(segment).replace(/~1/g, '/').replace(/~0/g, '~')
}

function collectComponents(
  spec: OpenApiSpec,
  roots: unknown[],
  security: SecurityRequirement[],
): Record<string, Record<string, any>> | undefined {
  const source = spec.components
  if (!source) return undefined

  const collected: Record<string, Record<string, any>> = {}
  const pending: unknown[] = [...roots]

  function include(section: string, name: string) {
    const component = source![section]?.[name]
    if (component === undefined) return
    const target = (collected[section] ??= {})
    // Marking before traversing is what stops reference cycles.
    if (Object.hasOwn(target, name)) return
    target[name] = component
    pending.push(component)
  }

  function includeRef(ref: string) {
    if (!ref.startsWith(COMPONENT_REF_PREFIX)) return
    const [section, name] = ref.slice(COMPONENT_REF_PREFIX.length).split('/')
    if (section && name)
      include(decodePointerSegment(section), decodePointerSegment(name))
  }

  for (const requirement of security) {
    for (const scheme of Object.keys(requirement))
      include('securitySchemes', scheme)
  }

  while (pending.length > 0) {
    const node = pending.pop()
    if (!node || typeof node !== 'object') continue
    if (Array.isArray(node)) {
      for (const child of node) pending.push(child)
      continue
    }
    for (const [key, value] of Object.entries(node)) {
      if (
        (key === '$ref' || key === '$dynamicRef') &&
        typeof value === 'string'
      ) {
        includeRef(value)
      } else if (
        key === 'discriminator' &&
        value &&
        typeof value === 'object'
      ) {
        const mapping =
          (value as { mapping?: Record<string, string> }).mapping ?? {}
        for (const target of Object.values(mapping)) {
          if (typeof target !== 'string') continue
          if (target.startsWith('#')) includeRef(target)
          else include('schemas', target)
        }
        pending.push(value)
      } else if (value && typeof value === 'object') {
        pending.push(value)
      }
    }
  }

  return Object.keys(collected).length > 0 ? collected : undefined
}

function baseSpec(spec: OpenApiSpec): OpenApiSpec {
  const base: OpenApiSpec = {
    openapi: spec.openapi,
    info: spec.info,
    paths: {},
  }
  if (spec.servers) base.servers = spec.servers
  if (spec.security) base.security = spec.security
  return base
}

export function sliceIntroSpec(spec: OpenApiSpec): OpenApiSpec {
  const intro = baseSpec(spec)
  const components = collectComponents(spec, [], spec.security ?? [])
  if (components) intro.components = components
  return intro
}

export function sliceOperationSpec(
  spec: OpenApiSpec,
  operationId: string,
  index?: Map<string, OperationEntry>,
): OpenApiSpec | null {
  const entry = index
    ? index.get(operationId)
    : listOperations(spec).find(item => item.operationId === operationId)
  if (!entry) return null

  const sourcePath = spec.paths[entry.path]!
  const pathItem: OpenApiPathItem = {}
  for (const field of PATH_ITEM_FIELDS) {
    if (sourcePath[field] !== undefined) pathItem[field] = sourcePath[field]
  }
  pathItem[entry.method] = entry.operation

  const slice = baseSpec(spec)
  slice.paths = { [entry.path]: pathItem }

  const security = [
    ...(spec.security ?? []),
    ...(entry.operation.security ?? []),
  ]
  const components = collectComponents(spec, [pathItem], security)
  if (components) slice.components = components

  return slice
}
