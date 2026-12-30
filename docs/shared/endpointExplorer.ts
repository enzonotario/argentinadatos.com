import type { NavGroup, NavItem, NavLink, NavOperation } from './navigation'
import { foldText } from './search/normalize'

export type ExplorerEntry = NavOperation | NavLink

export interface ExplorerSection {
  /** Subcategory titles below the category. Empty for direct entries. */
  path: string[]
  entries: ExplorerEntry[]
  /** Number of operations; links are not counted. */
  count: number
}

export interface ExplorerSubcategory {
  title: string
  count: number
}

export interface ExplorerCategory {
  title: string
  icon: string
  count: number
  subcategories: ExplorerSubcategory[]
  sections: ExplorerSection[]
}

export const FALLBACK_CATEGORY_ICON = 'i-mdi-folder-outline'

export const categoryIcons: Record<string, string> = {
  Eventos: 'i-mdi-calendar-star',
  'Cotizaciones históricas': 'i-mdi-chart-line',
  'Cotización actual': 'i-mdi-currency-usd',
  Finanzas: 'i-mdi-bank-outline',
  Política: 'i-mdi-account-tie-outline',
  Elecciones: 'i-mdi-vote-outline',
  Congreso: 'i-mdi-gavel',
  Geo: 'i-mdi-map-outline',
  Censo: 'i-mdi-account-group-outline',
  EPH: 'i-mdi-home-group',
  'Comercio exterior': 'i-mdi-ship',
  Actividad: 'i-mdi-factory',
  'Actividad por provincia': 'i-mdi-map-marker-radius',
  Consumo: 'i-mdi-cart-outline',
  Turismo: 'i-mdi-airplane',
  'Sector externo': 'i-mdi-earth',
  Clima: 'i-mdi-weather-partly-cloudy',
  Energía: 'i-mdi-lightning-bolt-outline',
  RIGI: 'i-mdi-hard-hat',
  Seguridad: 'i-mdi-shield-check-outline',
  Historia: 'i-mdi-book-clock-outline',
  API: 'i-mdi-api',
}

export function countEndpoints(entries: readonly ExplorerEntry[]): number {
  return entries.filter(entry => entry.type === 'operation').length
}

function sumCounts(sections: readonly ExplorerSection[]): number {
  return sections.reduce((total, section) => total + section.count, 0)
}

/** Lifts the items of untitled groups, which only add indentation. */
function flattenUntitled(items: readonly NavItem[]): NavItem[] {
  return items.flatMap(item =>
    item.type === 'group' && !item.title ? flattenUntitled(item.items) : [item],
  )
}

function collectSections(
  items: readonly NavItem[],
  path: string[],
): ExplorerSection[] {
  const flat = flattenUntitled(items)
  const entries = flat.filter(
    (item): item is ExplorerEntry => item.type !== 'group',
  )
  const sections: ExplorerSection[] = entries.length
    ? [{ path, entries, count: countEndpoints(entries) }]
    : []
  for (const item of flat) {
    if (item.type === 'group')
      sections.push(...collectSections(item.items, [...path, item.title]))
  }
  return sections
}

function buildCategory(
  title: string,
  icon: string,
  sections: ExplorerSection[],
): ExplorerCategory {
  const subcategories = new Map<string, number>()
  for (const section of sections) {
    const name = section.path[0]
    if (name !== undefined)
      subcategories.set(name, (subcategories.get(name) ?? 0) + section.count)
  }
  return {
    title,
    icon,
    count: sumCounts(sections),
    subcategories: [...subcategories].map(([name, count]) => ({
      title: name,
      count,
    })),
    sections,
  }
}

export function buildExplorerCategories(
  groups: readonly NavGroup[],
): ExplorerCategory[] {
  return groups.map(group =>
    buildCategory(
      group.title,
      categoryIcons[group.title] ?? FALLBACK_CATEGORY_ICON,
      collectSections(group.items, []),
    ),
  )
}

export function totalEndpoints(
  categories: readonly ExplorerCategory[],
): number {
  return categories.reduce((total, category) => total + category.count, 0)
}

export function sectionsForSubcategory(
  category: ExplorerCategory,
  subcategory: string | null,
): ExplorerSection[] {
  if (subcategory === null) return category.sections
  return category.sections.filter(section => section.path[0] === subcategory)
}

export function filterTerms(query: string): string[] {
  return foldText(query).split(/\s+/).filter(Boolean)
}

export function filterExplorerCategories(
  categories: readonly ExplorerCategory[],
  query: string,
): ExplorerCategory[] {
  const terms = filterTerms(query)
  if (!terms.length) return [...categories]

  const results: ExplorerCategory[] = []
  for (const category of categories) {
    const sections: ExplorerSection[] = []
    for (const section of category.sections) {
      const context = [category.title, ...section.path].join(' ')
      const entries = section.entries.filter(entry => {
        const target = entry.type === 'operation' ? entry.path : entry.to
        const haystack = foldText(`${context} ${entry.title} ${target}`)
        return terms.every(term => haystack.includes(term))
      })
      if (entries.length)
        sections.push({
          path: section.path,
          entries,
          count: countEndpoints(entries),
        })
    }
    if (sections.length)
      results.push(buildCategory(category.title, category.icon, sections))
  }
  return results
}
