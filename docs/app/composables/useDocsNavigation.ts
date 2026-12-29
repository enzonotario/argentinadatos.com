import {
  contentSlugs,
  navigation,
  pageLayouts,
} from '#build/docs-navigation.mjs'
import type {
  NavGroup,
  NavItem,
  NavLink,
  NavOperation,
} from '#shared/navigation'
import { flattenNavigation } from '#shared/navigation'
import type { PageLayoutOptions } from '#shared/pageLayout'
import { normalizeRoutePath, operationRoute } from '#shared/site'

export interface PagerLink {
  to: string
  title: string
  item?: NavLink | NavOperation
}

const operations = flattenNavigation(navigation.groups)
const operationIds = new Set(operations.map(page => page.operationId!))

const sidebarGroups: NavGroup[] = [
  { type: 'group', title: '', items: navigation.links },
  ...navigation.groups,
]

export function entryLink(item: NavLink | NavOperation): string {
  return item.type === 'operation' ? operationRoute(item.operationId) : item.to
}

const pagerLinks: PagerLink[] = []
const ancestorsByPath = new Map<string, Set<NavGroup>>()

function walk(items: NavItem[], ancestors: NavGroup[]) {
  for (const item of items) {
    if (item.type === 'group') {
      walk(item.items, [...ancestors, item])
      continue
    }
    const to = entryLink(item)
    if (ancestorsByPath.has(to)) continue
    ancestorsByPath.set(to, new Set(ancestors))
    pagerLinks.push({ to, title: item.title, item })
  }
}
walk(sidebarGroups, [])

export function hasOperation(operationId: string) {
  return operationIds.has(operationId)
}

export function hasContent(slug: string) {
  return contentSlugs.includes(slug)
}

export function useDocsNavigation() {
  const route = useRoute()
  const currentPath = computed(() => normalizeRoutePath(route.path))
  const layout = computed<PageLayoutOptions>(
    () => pageLayouts[currentPath.value] ?? {},
  )
  const hasSidebar = computed(() => layout.value.sidebar !== false)
  const activeGroups = computed(
    () => ancestorsByPath.get(currentPath.value) ?? new Set<NavGroup>(),
  )

  const surround = computed<[PagerLink | undefined, PagerLink | undefined]>(
    () => {
      const index = pagerLinks.findIndex(link => link.to === currentPath.value)
      const resolve = (
        override: PageLayoutOptions['prev'],
        fallback?: PagerLink,
      ) => (override === false ? undefined : (override ?? fallback))
      return [
        resolve(
          layout.value.prev,
          index > 0 ? pagerLinks[index - 1] : undefined,
        ),
        resolve(
          layout.value.next,
          index >= 0 ? pagerLinks[index + 1] : undefined,
        ),
      ]
    },
  )

  return {
    navigation,
    operations,
    sidebarGroups,
    currentPath,
    layout,
    hasSidebar,
    activeGroups,
    surround,
  }
}
