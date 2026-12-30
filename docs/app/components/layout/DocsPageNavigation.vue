<script setup lang="ts">
const { surround, currentPath } = useDocsNavigation()
const prev = computed(() => surround.value[0])
const next = computed(() => surround.value[1])
</script>

<template>
  <footer v-if="prev || next" class="VPDocFooter">
    <Ads />
    <EndpointExplorer v-if="currentPath === '/docs'" />
    <nav class="prev-next" aria-label="Navegación entre páginas">
      <div class="pager">
        <DocsLink v-if="prev" class="pager-link prev" :to="prev.to">
          <span class="desc">Página anterior</span>
          <span class="title">
            <DocsSidebarLabel v-if="prev.item" :item="prev.item" />
            <template v-else>{{ prev.title }}</template>
          </span>
        </DocsLink>
      </div>
      <div class="pager">
        <DocsLink v-if="next" class="pager-link next" :to="next.to">
          <span class="desc">Página siguiente</span>
          <span class="title">
            <DocsSidebarLabel v-if="next.item" :item="next.item" />
            <template v-else>{{ next.title }}</template>
          </span>
        </DocsLink>
      </div>
    </nav>
  </footer>
</template>

<style scoped>
.VPDocFooter {
  margin-top: 64px;
}

.edit-info {
  padding-bottom: 18px;
}

@media (min-width: 640px) {
  .edit-info {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-bottom: 14px;
  }
}

.edit-link-button {
  display: flex;
  align-items: center;
  border: 0;
  line-height: 32px;
  font-size: 14px;
  font-weight: 500;
  color: var(--vp-c-brand-1);
  transition: color 0.25s;
}

.edit-link-button:hover {
  color: var(--vp-c-brand-2);
}

.edit-link-icon {
  margin-right: 8px;
}

.prev-next {
  border-top: 1px solid var(--vp-c-divider);
  padding-top: 24px;
  display: grid;
  grid-row-gap: 8px;
}

@media (min-width: 640px) {
  .prev-next {
    grid-template-columns: repeat(2, 1fr);
    grid-column-gap: 16px;
  }
}

.pager-link {
  display: block;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  padding: 11px 16px 13px;
  width: 100%;
  height: 100%;
  transition: border-color 0.25s;
}

.pager-link:hover {
  border-color: var(--vp-c-brand-1);
}

.pager-link.next {
  margin-left: auto;
  text-align: right;
}

.desc {
  display: block;
  line-height: 20px;
  font-size: 12px;
  font-weight: 500;
  color: var(--vp-c-text-2);
}

.title {
  display: block;
  line-height: 20px;
  font-size: 14px;
  font-weight: 500;
  color: var(--vp-c-brand-1);
  transition: color 0.25s;
}
</style>
