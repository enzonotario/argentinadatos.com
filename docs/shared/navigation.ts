import type { OpenApiSpec, OperationEntry } from './openapi/sliceSpec'
import { listOperations } from './openapi/sliceSpec'
import { documentedOperations } from './documentedOperations'
import { GITHUB_URL, operationRoute } from './site'

export interface StaticLink {
  title: string
  to: string
  icon?: string
}

export interface GroupDefinition {
  title: string
  /** Operations must carry every listed tag. */
  tags?: string[]
  /** Explicit, ordered operation ids. */
  ids?: string[]
  collapsed?: boolean
  links?: StaticLink[]
  children?: GroupDefinition[]
}

export interface NavOperation {
  type: 'operation'
  operationId: string
  method: string
  path: string
  title: string
}

export interface NavLink {
  type: 'link'
  title: string
  to: string
  icon?: string
}

export interface NavGroup {
  type: 'group'
  title: string
  collapsed?: boolean
  items: NavItem[]
}

export type NavItem = NavOperation | NavLink | NavGroup

export interface DocsNavigation {
  links: NavLink[]
  groups: NavGroup[]
}

export interface NavigationBuildResult {
  navigation: DocsNavigation
  unmatched: string[]
  missing: string[]
  unknown: string[]
  undocumented: string[]
}

export const sidebarLinks: StaticLink[] = [
  { title: 'Introducción', to: '/docs', icon: 'i-mdi-book-open-page-variant' },
  { title: 'About', to: '/docs/about', icon: 'i-mdi-information-outline' },
  { title: 'Contact', to: '/docs/contact', icon: 'i-mdi-email-outline' },
  { title: 'Privacidad', to: '/docs/privacidad', icon: 'i-mdi-shield-lock' },
  {
    title: 'Deprecation',
    to: '/docs/deprecation',
    icon: 'i-mdi-timeline-clock-outline',
  },
  { title: 'GitHub', to: GITHUB_URL, icon: 'i-mdi-github' },
]

export const headerLinks: StaticLink[] = [
  { title: 'Sponsors', to: '/docs/sponsors' },
]

export const footerLinks: StaticLink[] = [
  { title: 'About', to: '/docs/about' },
  { title: 'Contact', to: '/docs/contact' },
  { title: 'Aviso Legal', to: '/docs/legal' },
  { title: 'Uso de los datos', to: '/docs/uso' },
  { title: 'Privacidad', to: '/docs/privacidad' },
  { title: 'Deprecation', to: '/docs/deprecation' },
]

// The untitled inner group keeps the indentation level of the previous sidebar.
function tagGroup(tag: string): GroupDefinition {
  return { title: tag, children: [{ title: '', tags: [tag] }] }
}

function finanzasGroup(tag: string, title = tag): GroupDefinition {
  return { title, tags: ['Finanzas', tag], collapsed: true }
}

export const navigationGroups: GroupDefinition[] = [
  tagGroup('Eventos'),
  tagGroup('Cotizaciones históricas'),
  {
    title: 'Cotización actual',
    children: [
      {
        title: '',
        links: [
          {
            title: 'DolarApi',
            to: 'https://dolarapi.com/',
            icon: 'i-mdi-currency-usd',
          },
        ],
      },
    ],
  },
  {
    title: 'Finanzas',
    children: [
      finanzasGroup('Índices'),
      finanzasGroup('IPC detallado'),
      finanzasGroup('Canastas'),
      finanzasGroup('Tasas'),
      finanzasGroup('Cauciones'),
      finanzasGroup('Créditos'),
      finanzasGroup('Rendimientos'),
      {
        ...finanzasGroup('FCI'),
        children: [{ title: 'Detalles', tags: ['Finanzas', 'FCI Detalles'] }],
      },
      finanzasGroup('Remesas'),
      finanzasGroup('Cobros'),
      finanzasGroup('Bancos'),
      finanzasGroup('Brokers'),
      finanzasGroup('FAL'),
      finanzasGroup('Balances'),
      finanzasGroup('MCP'),
      finanzasGroup('REM'),
      finanzasGroup('Presupuesto nacional'),
      finanzasGroup('Provincias', 'Finanzas provinciales'),
    ],
  },
  {
    title: 'Política',
    children: [
      { title: 'Índices', tags: ['Política', 'Índices'], collapsed: true },
    ],
  },
  tagGroup('Elecciones'),
  {
    title: 'Congreso',
    children: [
      {
        title: 'Senado',
        collapsed: true,
        ids: [
          'get-senado-senadores',
          'get-senado-senadores-dietas-mecanismos',
          'get-senado-presidencia',
        ],
        children: [
          {
            title: 'Bloques',
            ids: ['get-senado-bloques', 'get-senado-bloques-id'],
          },
          {
            title: 'Gasto',
            ids: [
              'get-senado-escala-salarial',
              'get-senado-gasto',
              'get-senado-senadores-id-personal',
            ],
          },
          {
            title: 'Comisiones',
            ids: [
              'get-senado-comisiones',
              'get-senado-comisiones-id',
              'get-senado-senadores-id-comisiones',
            ],
          },
          {
            title: 'Viajes',
            ids: [
              'get-senado-viajes',
              'get-senado-viajes-nacionales',
              'get-senado-viajes-nacionales-año',
              'get-senado-viajes-nacionales-año-mes',
              'get-senado-viajes-internacionales',
              'get-senado-viajes-internacionales-año',
              'get-senado-viajes-conteo',
              'get-senado-viajes-conteo-12m',
              'get-senado-senadores-id-viajes',
            ],
          },
          { title: 'Actas', ids: ['get-senado-actas-año', 'get-senado-actas'] },
        ],
      },
      {
        title: 'Diputados',
        collapsed: true,
        ids: [
          'get-diputados-diputados',
          'get-diputados-recinto',
          'get-diputados-recinto-historial',
        ],
        children: [
          {
            title: 'Períodos',
            ids: ['get-diputados-periodos', 'get-diputados-periodos-lista'],
          },
          {
            title: 'Comisiones',
            ids: [
              'get-diputados-comisiones',
              'get-diputados-comision',
              'get-diputados-diputado-comisiones',
            ],
          },
          {
            title: 'Misiones',
            ids: [
              'get-diputados-misiones',
              'get-diputados-misiones-lista',
              'get-diputados-misiones-año',
              'get-diputados-diputado-misiones',
            ],
          },
          {
            title: 'Viajes',
            ids: [
              'get-diputados-viajes',
              'get-diputados-viajes-nacionales',
              'get-diputados-viajes-conteo-12m',
              'get-diputados-viajes-conteo',
              'get-diputados-diputado-viajes',
            ],
          },
          {
            title: 'Actas',
            ids: ['get-diputados-actas-año', 'get-diputados-actas'],
          },
        ],
      },
    ],
  },
  tagGroup('Geo'),
  tagGroup('Censo'),
  tagGroup('EPH'),
  tagGroup('Comercio exterior'),
  tagGroup('Actividad'),
  tagGroup('Actividad por provincia'),
  tagGroup('Consumo'),
  tagGroup('Turismo'),
  tagGroup('Sector externo'),
  tagGroup('Clima'),
  tagGroup('Energía'),
  tagGroup('RIGI'),
  tagGroup('Seguridad'),
  tagGroup('Historia'),
  tagGroup('API'),
]

function toNavOperation({
  operationId,
  method,
  path,
  operation,
}: OperationEntry): NavOperation {
  return {
    type: 'operation',
    operationId,
    method: method.toUpperCase(),
    path,
    title:
      operation['x-sidebar-title'] ||
      operation.summary ||
      `${method.toUpperCase()} ${path}`,
  }
}

function toNavLink(link: StaticLink): NavLink {
  return { type: 'link', ...link }
}

export function buildNavigation(
  spec: OpenApiSpec,
  allowlist: readonly string[] = documentedOperations,
  definitions: GroupDefinition[] = navigationGroups,
): NavigationBuildResult {
  const allowed = new Set(allowlist.map(id => id.normalize('NFC')))
  const all = listOperations(spec)
  const specIds = new Set(all.map(entry => entry.operationId.normalize('NFC')))
  const operations = all.filter(entry =>
    allowed.has(entry.operationId.normalize('NFC')),
  )
  const undocumented = all
    .map(entry => entry.operationId)
    .filter(id => !allowed.has(id.normalize('NFC')))
  const unknown = [...allowed].filter(id => !specIds.has(id))
  const byId = new Map(operations.map(entry => [entry.operationId, entry]))
  const placed = new Set<string>()
  const missing: string[] = []

  function place(entry: OperationEntry): NavOperation {
    placed.add(entry.operationId)
    return toNavOperation(entry)
  }

  function buildGroup(definition: GroupDefinition): NavGroup {
    const items: NavItem[] = (definition.links ?? []).map(toNavLink)

    for (const id of definition.ids ?? []) {
      const entry = byId.get(id)
      if (!entry) missing.push(id)
      else if (!placed.has(id)) items.push(place(entry))
    }

    const tags = definition.tags
    if (tags?.length) {
      for (const entry of operations) {
        if (placed.has(entry.operationId)) continue
        if (tags.every(tag => entry.operation.tags?.includes(tag)))
          items.push(place(entry))
      }
    }

    for (const child of definition.children ?? []) {
      const group = buildGroup(child)
      if (group.items.length > 0) items.push(group)
    }

    const group: NavGroup = { type: 'group', title: definition.title, items }
    if (definition.collapsed) group.collapsed = true
    return group
  }

  const groups = definitions
    .map(buildGroup)
    .filter(group => group.items.length > 0)

  const unmatched = operations
    .map(entry => entry.operationId)
    .filter(id => !placed.has(id))

  return {
    navigation: { links: sidebarLinks.map(toNavLink), groups },
    unmatched,
    missing,
    unknown,
    undocumented,
  }
}

export interface FlatNavPage {
  to: string
  title: string
  group: string
  method?: string
  operationId?: string
  path?: string
}

export function flattenNavigation(
  groups: NavItem[],
  parents: string[] = [],
): FlatNavPage[] {
  const pages: FlatNavPage[] = []
  for (const item of groups) {
    if (item.type === 'group') {
      pages.push(
        ...flattenNavigation(
          item.items,
          item.title ? [...parents, item.title] : parents,
        ),
      )
    } else if (item.type === 'operation') {
      pages.push({
        to: operationRoute(item.operationId),
        title: item.title,
        group: parents.join(' · '),
        method: item.method,
        operationId: item.operationId,
        path: item.path,
      })
    }
  }
  return pages
}

export function isExternalLink(to: string): boolean {
  return /^https?:\/\//.test(to)
}
