import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { buildSearchIndex } from '../../shared/search/build'
import type { SearchContentPage, SearchIndex } from '../../shared/search/types'

export async function loadSearchIndex(): Promise<SearchIndex> {
  const { spec } = await loadSpec()
  const slugs = (await readdir(join(docsRootDir(), 'content')))
    .filter(file => file.endsWith('.md'))
    .map(file => file.slice(0, -3))
    .sort()

  const pages: SearchContentPage[] = []
  for (const slug of slugs) {
    const page = await loadContent(slug)
    if (page) pages.push({ slug, ...page })
  }
  return buildSearchIndex(spec, pages)
}
