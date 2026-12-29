export interface PagerOverride {
  title: string
  to: string
}

export interface PageLayoutOptions {
  layout?: 'doc' | 'home' | 'error'
  sidebar?: boolean
  prev?: false | PagerOverride
  next?: false | PagerOverride
}

export const staticPageLayouts: Record<string, PageLayoutOptions> = {
  '/': { layout: 'home', sidebar: false },
  '/docs': {
    next: { title: 'Feriados', to: '/docs/operations/get-feriados' },
  },
  '/docs/sponsors': { sidebar: false, prev: false, next: false },
}

export function parseFrontmatterLayout(source: string): PageLayoutOptions {
  const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? ''
  const options: PageLayoutOptions = {}
  for (const key of ['sidebar', 'prev', 'next'] as const) {
    if (new RegExp(`^${key}:\\s*false\\s*$`, 'm').test(frontmatter))
      options[key] = false
  }
  return options
}
