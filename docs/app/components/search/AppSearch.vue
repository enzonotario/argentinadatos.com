<script setup lang="ts">
const AppSearchModal = defineAsyncComponent({
  loader: () => import('./AppSearchModal.vue'),
  onError(_error, retry, fail, attempts) {
    if (attempts <= 2) retry()
    else fail()
  },
})

const { load } = useDocsSearch()
const open = ref(false)
const mounted = ref(false)
const isMac = ref(false)
const button = useTemplateRef<HTMLButtonElement>('button')
let returnFocus: HTMLElement | null = null

function preload() {
  load()
  import('./AppSearchModal.vue').catch(() => {})
}

function show() {
  const active = document.activeElement
  returnFocus =
    active instanceof HTMLElement && active !== document.body
      ? active
      : button.value
  mounted.value = true
  open.value = true
  load()
}

function restoreFocus() {
  const target = returnFocus?.isConnected ? returnFocus : button.value
  target?.focus({ preventScroll: true })
  returnFocus = null
}

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) ||
    !!target.closest(
      '[role="textbox"], [role="combobox"], [contenteditable="true"]',
    )
  )
}

function onKeydown(event: KeyboardEvent) {
  if (event.defaultPrevented || event.isComposing) return
  const key = event.key.toLowerCase()
  if (
    key === 'k' &&
    (event.metaKey || event.ctrlKey) &&
    !event.altKey &&
    !event.shiftKey
  ) {
    event.preventDefault()
    if (open.value) open.value = false
    else show()
    return
  }
  if (
    event.key === '/' &&
    !open.value &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !isEditable(event.target)
  ) {
    event.preventDefault()
    show()
  }
}

onMounted(() => {
  isMac.value = /mac|iphone|ipad/i.test(
    navigator.platform || navigator.userAgent,
  )
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="AppSearch">
    <button
      ref="button"
      type="button"
      class="AppSearch-button"
      aria-label="Buscar en la documentación"
      aria-haspopup="dialog"
      :aria-expanded="open"
      aria-keyshortcuts="Control+K Meta+K /"
      @click="show"
      @pointerenter="preload"
      @focus="preload"
    >
      <span class="AppSearch-container">
        <span class="vp-icon AppSearch-icon" aria-hidden="true" />
        <span class="AppSearch-label">Buscar</span>
      </span>
      <span class="AppSearch-keys" aria-hidden="true">
        <kbd class="AppSearch-key">{{ isMac ? '⌘' : 'Ctrl' }}</kbd>
        <kbd class="AppSearch-key">K</kbd>
      </span>
    </button>

    <AppSearchModal v-if="mounted" v-model:open="open" @closed="restoreFocus" />
  </div>
</template>

<style scoped>
.AppSearch-button {
  display: flex;
  justify-content: center;
  align-items: center;
  margin: 0;
  border: 0;
  border-radius: 40px;
  padding: 0;
  width: 48px;
  height: 55px;
  font-weight: 500;
  color: var(--vp-c-text-2);
  background: transparent;
  user-select: none;
  transition: border-color 0.25s;
}

.AppSearch-button:hover,
.AppSearch-button:focus {
  color: var(--vp-c-text-1);
}

.AppSearch-button:focus {
  outline: 1px dotted;
  outline: 5px auto -webkit-focus-ring-color;
}

.AppSearch-button:focus:not(:focus-visible) {
  outline: none !important;
}

.AppSearch-container {
  display: flex;
  align-items: center;
}

.AppSearch-icon {
  --icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' stroke-width='1.6' viewBox='0 0 20 20'%3E%3Cpath fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' d='m14.386 14.386 4.088 4.088-4.088-4.088A7.533 7.533 0 1 1 3.733 3.733a7.533 7.533 0 0 1 10.653 10.653z'/%3E%3C/svg%3E");
  position: relative;
  width: 16px;
  height: 16px;
  color: var(--vp-c-text-1);
  transition: color 0.5s;
}

.AppSearch-label {
  display: none;
  margin-top: 2px;
  padding: 0 16px 0 0;
  font-size: 13px;
  font-weight: 500;
  color: var(--vp-c-text-2);
  transition: color 0.5s;
}

.AppSearch-button:hover .AppSearch-label,
.AppSearch-button:hover .AppSearch-icon {
  color: var(--vp-c-text-1);
}

.AppSearch-keys {
  display: none;
  align-items: center;
  direction: ltr;
}

.AppSearch-key {
  display: block;
  position: relative;
  top: -1px;
  margin: 2px 0 0 0;
  border: 1px solid var(--vp-c-divider);
  border-right: none;
  border-radius: 4px 0 0 4px;
  padding: 0 0 2px 6px;
  height: 22px;
  line-height: 22px;
  font-family: var(--vp-font-family-base);
  font-size: 12px;
  font-weight: 500;
  color: var(--vp-c-text-2);
  transition:
    color 0.5s,
    border-color 0.5s;
}

.AppSearch-key + .AppSearch-key {
  border-right: 1px solid var(--vp-c-divider);
  border-left: none;
  border-radius: 0 4px 4px 0;
  padding-left: 2px;
  padding-right: 6px;
}

@media (min-width: 768px) {
  .AppSearch-button {
    justify-content: flex-start;
    border: 1px solid transparent;
    border-radius: 8px;
    padding: 0 10px 0 12px;
    width: 100%;
    height: 40px;
    background-color: var(--vp-c-bg-alt);
  }

  .AppSearch-button:hover {
    border-color: var(--vp-c-brand-1);
    background: var(--vp-c-bg-alt);
  }

  .AppSearch-icon {
    top: 1px;
    margin-right: 8px;
    width: 14px;
    height: 14px;
    color: var(--vp-c-text-2);
  }

  .AppSearch-label {
    display: inline-block;
  }

  .AppSearch-keys {
    display: flex;
  }
}
</style>
