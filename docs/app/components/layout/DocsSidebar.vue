<script setup lang="ts">
const props = defineProps<{ open: boolean }>()
const docsNavigation = useDocsNavigation()
provide('docsNavigation', docsNavigation)

const aside = useTemplateRef<HTMLElement>('aside')

async function revealActiveItem(smooth = false) {
  // Let ancestor groups expand before measuring.
  await nextTick()
  const container = aside.value
  const item = container?.querySelector<HTMLElement>(
    '.VPSidebarItem.is-active > .item',
  )
  if (!container || !item) return

  const itemRect = item.getBoundingClientRect()
  if (!itemRect.height) return

  const asideRect = container.getBoundingClientRect()
  const visibleTop = asideRect.top
  const visibleBottom = asideRect.top + container.clientHeight

  if (itemRect.top >= visibleTop && itemRect.bottom <= visibleBottom) return

  const offset =
    itemRect.top + itemRect.height / 2 - (visibleTop + visibleBottom) / 2
  const reduceMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches

  container.scrollTo({
    top: container.scrollTop + offset,
    left: container.scrollLeft,
    behavior: smooth && !reduceMotion ? 'smooth' : 'instant',
  })
}

onMounted(() => revealActiveItem())

watch(docsNavigation.currentPath, () => revealActiveItem(true), {
  flush: 'post',
})

watch(
  () => props.open,
  open => {
    if (open) revealActiveItem()
  },
  { flush: 'post' },
)
</script>

<template>
  <aside ref="aside" class="VPSidebar" :class="{ open }" @click.stop>
    <nav
      id="VPSidebarNav"
      class="nav"
      aria-label="Navegación de la documentación"
      tabindex="-1"
    >
      <div
        v-for="(group, index) in docsNavigation.sidebarGroups"
        :key="index"
        class="group"
      >
        <DocsSidebarItem :item="group" :depth="0" />
      </div>
    </nav>
  </aside>
</template>

<style scoped>
.VPSidebar {
  position: fixed;
  top: var(--vp-layout-top-height, 0px);
  bottom: 0;
  left: 0;
  z-index: var(--vp-z-index-sidebar);
  padding: 32px 32px 96px;
  width: calc(100vw - 64px);
  max-width: 320px;
  background-color: var(--vp-sidebar-bg-color);
  opacity: 0;
  box-shadow: var(--vp-c-shadow-3);
  overflow-x: hidden;
  overflow-y: auto;
  transform: translateX(-100%);
  transition:
    opacity 0.5s,
    transform 0.25s ease;
  overscroll-behavior: contain;
}

.VPSidebar.open {
  opacity: 1;
  visibility: visible;
  transform: translateX(0);
  transition:
    opacity 0.25s,
    transform 0.5s cubic-bezier(0.19, 1, 0.22, 1);
}

.dark .VPSidebar {
  box-shadow: var(--vp-shadow-1);
}

@media (min-width: 960px) {
  .VPSidebar {
    top: calc(var(--vp-layout-top-height, 0px) + var(--vp-nav-height));
    padding-top: 0;
    width: var(--vp-sidebar-width);
    max-width: 100%;
    background-color: var(--vp-sidebar-bg-color);
    opacity: 1;
    visibility: visible;
    box-shadow: none;
    transform: translateX(0);
  }
}

@media (min-width: 1440px) {
  .VPSidebar {
    padding-left: max(
      32px,
      calc((100% - (var(--vp-layout-max-width) - 64px)) / 2)
    );
    width: calc(
      (100% - (var(--vp-layout-max-width) - 64px)) / 2 +
        var(--vp-sidebar-width) - 32px
    );
  }
}

.nav {
  outline: 0;
}

.no-transition :deep(.caret-icon) {
  transition: none;
}

.group + .group {
  border-top: 1px solid var(--vp-c-divider);
  padding-top: 10px;
}

@media (min-width: 960px) {
  .group {
    padding-top: 10px;
    width: calc(var(--vp-sidebar-width) - 64px);
  }
}
</style>
