<script setup lang="ts">
import {
  buildExplorerCategories,
  filterExplorerCategories,
  filterTerms,
  sectionsForSubcategory,
  totalEndpoints,
} from '#shared/endpointExplorer'

const HEADING_ID = 'explorar-endpoints'
const INPUT_ID = 'explorar-endpoints-filtro'
const PANEL_ID = 'explorar-endpoints-panel'

const { navigation } = useDocsNavigation()
const categories = buildExplorerCategories(navigation.groups)
const total = totalEndpoints(categories)

const query = ref('')
const input = ref<HTMLInputElement>()
const selected = ref<string | null>(null)
const subcategory = ref<string | null>(null)

const filtering = computed(() => filterTerms(query.value).length > 0)
const results = computed(() =>
  filtering.value ? filterExplorerCategories(categories, query.value) : [],
)
const resultCount = computed(() =>
  results.value.reduce(
    (sum, category) =>
      sum +
      category.sections.reduce(
        (count, section) => count + section.entries.length,
        0,
      ),
    0,
  ),
)

function endpointLabel(count: number) {
  return `${count} ${count === 1 ? 'endpoint' : 'endpoints'}`
}

function toggle(title: string) {
  selected.value = selected.value === title ? null : title
  subcategory.value = null
}

function clear() {
  query.value = ''
  input.value?.focus()
}
</script>

<template>
  <section class="EndpointExplorer" :aria-labelledby="HEADING_ID">
    <div class="vp-doc">
      <DocsHeading :id="HEADING_ID" as="h2" title="Explorar endpoints" />
      <p class="intro">
        {{ endpointLabel(total) }} organizados en {{ categories.length }}
        categorías.
      </p>
    </div>

    <div class="filter">
      <label :for="INPUT_ID" class="visually-hidden">Filtrar endpoints</label>
      <UIcon
        mode="svg"
        name="i-mdi-magnify"
        class="filter-icon"
        aria-hidden="true"
      />
      <input
        :id="INPUT_ID"
        ref="input"
        v-model="query"
        type="search"
        class="filter-input"
        placeholder="Filtrar endpoints…"
        autocomplete="off"
        spellcheck="false"
        @keydown.esc="clear"
      />
      <button
        v-if="query"
        type="button"
        class="clear"
        aria-label="Limpiar filtro"
        @click="clear"
      >
        <UIcon
          mode="svg"
          name="i-mdi-close"
          class="clear-icon"
          aria-hidden="true"
        />
      </button>
    </div>

    <p
      class="status"
      :class="{ visible: filtering }"
      aria-live="polite"
      aria-atomic="true"
    >
      <template v-if="filtering">
        {{ resultCount }} {{ resultCount === 1 ? 'resultado' : 'resultados' }}
      </template>
    </p>

    <div v-if="filtering" class="results">
      <div v-if="!results.length" class="empty">
        <p>No se encontraron endpoints para «{{ query.trim() }}».</p>
        <button type="button" class="empty-action" @click="clear">
          Limpiar filtro
        </button>
      </div>
      <div v-for="category in results" :key="category.title" class="result">
        <h3 class="result-heading">
          <UIcon
            mode="svg"
            :name="category.icon"
            class="result-icon"
            aria-hidden="true"
          />
          {{ category.title }}
        </h3>
        <EndpointExplorerList :sections="category.sections" heading="h4" />
      </div>
    </div>

    <div v-else class="grid">
      <template v-for="category in categories" :key="category.title">
        <button
          type="button"
          class="card"
          :class="{ selected: selected === category.title }"
          :aria-expanded="selected === category.title"
          :aria-controls="selected === category.title ? PANEL_ID : undefined"
          @click="toggle(category.title)"
        >
          <UIcon
            mode="svg"
            :name="category.icon"
            class="card-icon"
            aria-hidden="true"
          />
          <span class="card-title">{{ category.title }}</span>
          <span class="card-count">
            {{
              category.count ? endpointLabel(category.count) : 'Enlace externo'
            }}
          </span>
        </button>

        <div
          v-if="selected === category.title"
          :id="PANEL_ID"
          class="panel"
          role="region"
          :aria-label="category.title"
        >
          <div
            v-if="category.subcategories.length"
            class="chips"
            role="group"
            aria-label="Subcategorías"
          >
            <button
              type="button"
              class="chip"
              :aria-pressed="subcategory === null"
              @click="subcategory = null"
            >
              Todas <span class="chip-count">{{ category.count }}</span>
            </button>
            <button
              v-for="sub in category.subcategories"
              :key="sub.title"
              type="button"
              class="chip"
              :aria-pressed="subcategory === sub.title"
              @click="subcategory = sub.title"
            >
              {{ sub.title }} <span class="chip-count">{{ sub.count }}</span>
            </button>
          </div>
          <EndpointExplorerList
            :sections="sectionsForSubcategory(category, subcategory)"
          />
        </div>
      </template>
    </div>
  </section>
</template>

<style scoped>
.EndpointExplorer {
  margin-bottom: 48px;
}

.intro {
  color: var(--vp-c-text-2);
}

.filter {
  position: relative;
  display: flex;
  align-items: center;
  margin-bottom: 16px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background-color: var(--vp-c-bg-soft);
  transition: border-color 0.25s;
}

.filter:hover {
  border-color: var(--vp-c-border);
}

.filter:focus-within {
  border-color: var(--vp-c-brand-1);
}

.filter:has(.filter-input:focus-visible) {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.filter-icon {
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  margin-left: 12px;
  color: var(--vp-c-text-2);
}

.filter-input {
  flex: 1;
  min-width: 0;
  height: 44px;
  padding: 0 12px;
  font-size: 16px;
  color: var(--vp-c-text-1);
}

.filter-input::-webkit-search-cancel-button {
  -webkit-appearance: none;
  appearance: none;
}

.clear {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  margin-right: 6px;
  border-radius: 6px;
  color: var(--vp-c-text-2);
}

.clear:hover {
  color: var(--vp-c-text-1);
  background-color: var(--vp-c-default-soft);
}

.clear-icon {
  width: 18px;
  height: 18px;
}

.status.visible {
  margin-bottom: 16px;
  font-size: 14px;
  color: var(--vp-c-text-2);
}

.results {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.result-heading {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  font-size: 16px;
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.result-icon {
  width: 20px;
  height: 20px;
  color: var(--vp-c-brand-1);
}

.empty {
  padding: 24px;
  border: 1px dashed var(--vp-c-border);
  border-radius: 8px;
  text-align: center;
  color: var(--vp-c-text-2);
}

.empty-action {
  margin-top: 8px;
  font-weight: 500;
  color: var(--vp-c-brand-1);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  /* Lets the rest of the selected row fill in before the full-width panel. */
  grid-auto-flow: row dense;
  gap: 12px;
}

@media (min-width: 640px) {
  .grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (min-width: 1100px) {
  .grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  min-width: 0;
  padding: 14px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background-color: var(--vp-c-bg-soft);
  text-align: left;
  transition:
    border-color 0.25s,
    background-color 0.25s;
}

.card:hover {
  border-color: var(--vp-c-brand-1);
}

.card.selected {
  border-color: var(--vp-c-brand-1);
  background-color: var(--vp-c-brand-soft);
}

.card-icon {
  width: 24px;
  height: 24px;
  margin-bottom: 4px;
  color: var(--vp-c-brand-1);
}

.card-title {
  font-size: 14px;
  font-weight: 600;
  line-height: 20px;
  color: var(--vp-c-text-1);
  overflow-wrap: break-word;
}

.card.selected .card-title {
  color: var(--vp-c-brand-1);
}

.card-count {
  margin-top: auto;
  font-size: 12px;
  line-height: 18px;
  color: var(--vp-c-text-2);
}

.panel {
  grid-column: 1 / -1;
  min-width: 0;
  padding: 16px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background-color: var(--vp-c-bg-soft);
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 16px;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 999px;
  background-color: var(--vp-c-bg);
  font-size: 13px;
  font-weight: 500;
  line-height: 18px;
  color: var(--vp-c-text-2);
  transition:
    border-color 0.25s,
    color 0.25s;
}

.chip:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-text-1);
}

.chip[aria-pressed='true'] {
  border-color: var(--vp-c-brand-1);
  background-color: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
}

.chip-count {
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  opacity: 0.8;
}

.EndpointExplorer button:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}
</style>
