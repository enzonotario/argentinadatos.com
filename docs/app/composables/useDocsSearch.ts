import type { SearchEngine } from '#shared/search/engine'
import type { SearchIndex } from '#shared/search/types'
import { SEARCH_DATA_URL } from '#shared/site'

type SearchStatus = 'idle' | 'loading' | 'ready' | 'error'

const status = ref<SearchStatus>('idle')
const engine = shallowRef<SearchEngine | null>(null)

async function fetchIndex(): Promise<SearchIndex> {
  const response = await fetch(SEARCH_DATA_URL)
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const index = (await response.json()) as SearchIndex
  if (!Array.isArray(index?.documents)) throw new Error('Invalid search index')
  return index
}

async function load() {
  if (import.meta.server) return
  if (status.value === 'loading' || status.value === 'ready') return
  status.value = 'loading'
  try {
    const [{ createSearchEngine }, index] = await Promise.all([
      import('#shared/search/engine'),
      fetchIndex(),
    ])
    engine.value = markRaw(createSearchEngine(index))
    status.value = 'ready'
  } catch {
    status.value = 'error'
  }
}

export function useDocsSearch() {
  return { status: readonly(status), engine, load }
}
