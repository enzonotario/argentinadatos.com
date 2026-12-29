<script setup lang="ts">
import type { CommandPaletteGroup, CommandPaletteItem } from '@nuxt/ui'
import type { SearchHit } from '#shared/search/engine'

const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ closed: [] }>()

const RESULT_LIMIT = 40
const PAGE_LIMIT = 10

interface SearchItem extends CommandPaletteItem {
  hit: SearchHit
}

const router = useRouter()
const route = useRoute()
const { status, engine, load } = useDocsSearch()
const query = ref('')

const hits = computed<SearchHit[]>(() => {
  if (!engine.value) return []
  return query.value.trim()
    ? engine.value.search(query.value, RESULT_LIMIT)
    : engine.value.suggestions()
})

async function navigate(hit: SearchHit) {
  open.value = false
  const [path = '', hash] = hit.document.to.split('#')
  await router.push(hash ? { path, hash: `#${hash}` } : path)
}

function toItem(hit: SearchHit): SearchItem {
  return {
    id: hit.document.to,
    label: hit.document.title,
    hit,
    onSelect: () => navigate(hit),
  }
}

const groups = computed<CommandPaletteGroup<SearchItem>[]>(() => {
  const operations = hits.value.filter(hit => hit.document.kind === 'operation')
  const pages = hits.value
    .filter(hit => hit.document.kind === 'page')
    .slice(0, PAGE_LIMIT)
  const result: CommandPaletteGroup<SearchItem>[] = [
    { id: 'operations', label: 'Endpoints', items: operations.map(toItem) },
    { id: 'pages', label: 'Páginas', items: pages.map(toItem) },
  ]
  if ((pages[0]?.score ?? -1) > (operations[0]?.score ?? -1)) result.reverse()
  return result
})

const resultCount = computed(() =>
  groups.value.reduce((sum, group) => sum + (group.items?.length ?? 0), 0),
)

const announcement = computed(() => {
  if (status.value === 'loading') return 'Cargando el índice de búsqueda'
  if (status.value === 'error') return 'No se pudo cargar el índice de búsqueda'
  if (!query.value.trim()) return 'Sugerencias de búsqueda'
  if (!resultCount.value) return 'No se encontraron resultados'
  return resultCount.value === 1
    ? '1 resultado'
    : `${resultCount.value} resultados`
})

const inputProps = {
  'aria-label': 'Buscar en la documentación',
  autocomplete: 'off',
  spellcheck: false,
} as const

const palette = useTemplateRef<HTMLElement>('palette')

function focusInput() {
  palette.value?.querySelector('input')?.focus()
}

async function retry() {
  focusInput()
  await load()
}

watch(open, value => {
  if (!value) query.value = ''
})

watch(
  () => route.fullPath,
  () => (open.value = false),
)

function onCloseAutoFocus(event: Event) {
  event.preventDefault()
  emit('closed')
}

function onOpenAutoFocus(event: Event) {
  event.preventDefault()
  nextTick(focusInput)
}
</script>

<template>
  <UModal
    v-model:open="open"
    title="Buscar en la documentación"
    description="Busque endpoints y páginas de la documentación de ArgentinaDatos."
    :content="{ onOpenAutoFocus, onCloseAutoFocus }"
    :ui="{ overlay: 'AppSearchModal-overlay', content: 'AppSearchModal' }"
  >
    <template #content>
      <div ref="palette" class="AppSearchModal-body">
        <UCommandPalette
          v-model:search-term="query"
          class="AppSearchModal-palette"
          :groups="groups as CommandPaletteGroup[]"
          ignore-filter
          preserve-group-order
          loop
          :fuse="{ resultLimit: RESULT_LIMIT }"
          icon="i-lucide-search"
          loading-icon="i-lucide-loader-circle"
          :loading="status === 'loading'"
          placeholder="Buscar endpoints, campos o páginas"
          :input="inputProps"
        >
          <template #close>
            <button
              type="button"
              class="AppSearchModal-close"
              aria-label="Cerrar la búsqueda"
              @click="open = false"
            >
              <UIcon mode="svg" name="i-lucide-x" class="size-5" />
            </button>
          </template>

          <template #item="{ item }">
            <AppSearchResult :hit="(item as SearchItem).hit" />
          </template>

          <template #empty>
            <div class="AppSearchModal-state">
              <template v-if="status === 'error'">
                <p class="AppSearchModal-stateTitle">
                  No se pudo cargar el índice de búsqueda.
                </p>
                <p>Revise su conexión e inténtelo de nuevo.</p>
                <button
                  type="button"
                  class="AppSearchModal-retry"
                  @click="retry"
                  @keydown.enter.stop
                >
                  Reintentar
                </button>
              </template>
              <p v-else-if="status !== 'ready'">
                Cargando el índice de búsqueda…
              </p>
              <template v-else>
                <span
                  class="vpi-search AppSearchModal-stateIcon"
                  aria-hidden="true"
                />
                <p class="AppSearchModal-stateTitle">
                  No se encontraron resultados para «{{ query.trim() }}».
                </p>
                <p>
                  Pruebe con otro término, el nombre de un campo o una parte de
                  la ruta.
                </p>
              </template>
            </div>
          </template>

          <template #footer>
            <ul class="AppSearchModal-commands" aria-hidden="true">
              <li><kbd>↵</kbd> abrir</li>
              <li><kbd>↑</kbd><kbd>↓</kbd> navegar</li>
              <li><kbd>esc</kbd> cerrar</li>
            </ul>
            <span
              v-if="status === 'ready' && query.trim() && resultCount"
              class="AppSearchModal-count"
            >
              {{ announcement }}
            </span>
          </template>
        </UCommandPalette>
        <p class="sr-only" role="status" aria-live="polite">
          {{ announcement }}
        </p>
      </div>
    </template>
  </UModal>
</template>

<style>
/* Keeps section anchors reached from search clear of the fixed navigation. */
.vp-doc :is(h1, h2, h3, h4, h5, h6)[id] {
  scroll-margin-top: calc(var(--vp-nav-height) + 24px);
}

@media (max-width: 959px) {
  .vp-doc :is(h1, h2, h3, h4, h5, h6)[id] {
    scroll-margin-top: calc(var(--vp-nav-height) + 72px);
  }
}

.AppSearchModal-overlay[data-slot='overlay'] {
  z-index: 200;
  background: var(--vp-backdrop-bg-color);
}

.AppSearchModal[data-slot='content'] {
  --search-hit-bg: var(--vp-c-bg);
  --search-hit-shadow: 0 1px 3px 0 var(--vp-c-divider);
  --search-input-bg: var(--vp-c-white);
  --search-active-text: var(--vp-c-neutral-inverse);
  z-index: 201;
  top: 0;
  left: 0;
  translate: none;
  width: 100%;
  max-width: 100%;
  height: 100dvh;
  max-height: 100dvh;
  border-radius: 0;
  box-shadow: none;
  overflow: hidden;
  font-family: var(--vp-font-family-base);
  font-size: 16px;
  line-height: 24px;
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg-soft);
}

.dark .AppSearchModal[data-slot='content'] {
  --search-hit-bg: var(--vp-c-default-soft);
  --search-hit-shadow: none;
  --search-input-bg: var(--vp-c-default-soft);
}

@media (min-width: 768px) {
  .AppSearchModal[data-slot='content'] {
    top: 60px;
    left: 50%;
    translate: -50% 0;
    width: calc(100vw - 32px);
    max-width: 640px;
    height: auto;
    max-height: min(640px, calc(100dvh - 92px));
    border-radius: 6px;
    box-shadow: var(--vp-shadow-3);
  }

  .dark .AppSearchModal[data-slot='content'] {
    box-shadow: none;
  }
}

.AppSearchModal-body {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  border: 0;
}

.AppSearchModal-palette {
  flex: 1;
  min-height: 0;
}

.AppSearchModal-palette > * {
  border: 0;
}

.AppSearchModal-palette > [data-slot='input'] {
  flex-shrink: 0;
  margin: 12px 12px 0;
  border: 1px solid var(--vp-c-brand-1);
  border-radius: 4px;
  background: var(--search-input-bg);
}

.AppSearchModal-palette [data-slot='input'] > [data-slot='base'] {
  height: 54px;
  padding: 0 48px 0 44px;
  border-radius: 4px;
  font-family: inherit;
  font-size: 1.2em;
  color: var(--vp-c-text-1);
  background: transparent;
}

.AppSearchModal-palette [data-slot='input'] > [data-slot='base']::placeholder {
  color: var(--vp-c-text-2);
  opacity: 1;
}

.AppSearchModal-palette [data-slot='leading'],
.AppSearchModal-palette [data-slot='trailing'] {
  padding: 0 12px;
}

.AppSearchModal-palette [data-slot='leadingIcon'] {
  width: 22px;
  height: 22px;
  color: var(--vp-c-brand-1);
}

.AppSearchModal-close {
  display: flex;
  padding: 4px;
  border-radius: 4px;
  color: var(--vp-c-text-2);
}

.AppSearchModal-close:hover {
  color: var(--vp-c-brand-1);
}

.AppSearchModal-palette > [data-slot='content'] {
  flex: 1;
  min-height: 0;
}

.AppSearchModal-palette [data-slot='viewport'] {
  padding: 0 12px 16px;
  scroll-padding: 44px 0 8px;
  scrollbar-width: thin;
  scrollbar-color: var(--vp-c-text-3) transparent;
}

.AppSearchModal-palette [data-slot='group'] {
  padding: 0;
  border: 0;
}

.AppSearchModal-palette [data-slot='label'] {
  position: sticky;
  top: 0;
  z-index: 2;
  padding: 8px 0 0;
  font-size: 0.85em;
  font-weight: 600;
  line-height: 32px;
  color: var(--vp-c-brand-1);
  background: var(--vp-c-bg-soft);
}

.AppSearchModal-palette [data-slot='item'] {
  display: block;
  width: 100%;
  margin-bottom: 4px;
  text-align: left;
  padding: 10px 12px;
  border-radius: 4px;
  color: var(--vp-c-text-1);
  background: var(--search-hit-bg);
  box-shadow: var(--search-hit-shadow);
  cursor: pointer;
}

.AppSearchModal-palette [data-slot='item']::before {
  display: none;
}

.AppSearchModal-palette [data-slot='item'][data-highlighted] {
  color: var(--search-active-text);
  background: var(--vp-c-brand-1);
}

.AppSearchHit {
  display: flex;
  align-items: center;
  gap: 10px;
}

.AppSearchHit-leading {
  display: flex;
  flex-shrink: 0;
  justify-content: center;
  width: 36px;
}

.AppSearchHit-method {
  padding: 0 4px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 600;
  line-height: 18px;
}

.AppSearchHit-page {
  width: 18px;
  height: 18px;
  color: var(--vp-c-text-2);
}

.AppSearchHit-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  line-height: 1.35;
}

.AppSearchHit-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  column-gap: 12px;
}

.AppSearchHit-title {
  font-size: 14px;
  font-weight: 600;
}

.AppSearchHit-group {
  font-size: 12px;
  color: var(--vp-c-text-2);
}

.AppSearchHit-path {
  overflow: hidden;
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
  color: var(--vp-c-text-2);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.AppSearchHit-context {
  margin-top: 4px;
  font-size: 12px;
  color: var(--vp-c-text-2);
  overflow-wrap: anywhere;
}

.AppSearchHit-contextLabel {
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.AppSearchHit-enter {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  visibility: hidden;
}

.AppSearchHighlight {
  padding: 0;
  font-weight: 600;
  color: var(--vp-c-brand-1);
  background: none;
}

[data-highlighted] .AppSearchHit-group,
[data-highlighted] .AppSearchHit-path,
[data-highlighted] .AppSearchHit-context,
[data-highlighted] .AppSearchHit-contextLabel,
[data-highlighted] .AppSearchHit-page,
[data-highlighted] .AppSearchHighlight {
  color: inherit;
}

[data-highlighted] .AppSearchHighlight {
  text-decoration: underline;
  text-underline-offset: 2px;
}

[data-highlighted] .AppSearchHit-enter {
  visibility: visible;
}

.AppSearchModal-palette [data-slot='empty'] {
  padding: 0;
  color: var(--vp-c-text-2);
}

.AppSearchModal-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 36px 24px;
  font-size: 14px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.AppSearchModal-stateIcon {
  width: 32px;
  height: 32px;
  margin-bottom: 8px;
  color: var(--vp-c-text-3);
}

.AppSearchModal-stateTitle {
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.AppSearchModal-retry {
  margin-top: 12px;
  padding: 6px 16px;
  border-radius: 20px;
  font-weight: 600;
  color: var(--vp-button-brand-text);
  background: var(--vp-button-brand-bg);
}

.AppSearchModal-retry:hover {
  background: var(--vp-button-brand-hover-bg);
}

.AppSearchModal-palette > [data-slot='footer'] {
  display: none;
}

@media (min-width: 768px) {
  .AppSearchModal-palette > [data-slot='footer'] {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: space-between;
    height: 44px;
    padding: 0 12px;
    border-top: 1px solid var(--vp-c-divider);
    font-size: 12px;
    color: var(--vp-c-text-2);
    background: var(--vp-c-bg);
  }
}

.AppSearchModal-commands {
  display: flex;
  gap: 14px;
}

.AppSearchModal-commands li {
  display: flex;
  align-items: center;
  gap: 4px;
}

.AppSearchModal-commands kbd {
  min-width: 20px;
  padding: 0 4px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 4px;
  font-family: var(--vp-font-family-base);
  font-size: 11px;
  line-height: 18px;
  text-align: center;
}

@media (max-width: 767px) {
  .AppSearchModal-palette > [data-slot='input'] {
    margin: 10px 10px 0;
  }

  .AppSearchModal-palette [data-slot='input'] > [data-slot='base'] {
    font-size: 16px;
  }

  .AppSearchModal-palette [data-slot='viewport'] {
    padding: 0 10px 16px;
  }

  .AppSearchHit {
    align-items: flex-start;
    gap: 8px;
  }

  .AppSearchHit-leading {
    margin-top: 1px;
  }

  .AppSearchHit-enter {
    display: none;
  }
}
</style>
