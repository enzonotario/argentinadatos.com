<script setup lang="ts">
import { footerLinks } from '#shared/navigation'
import { LICENSE_URL } from '#shared/site'

defineProps<{ hasSidebar: boolean }>()
</script>

<template>
  <footer class="VPFooter" :class="{ 'has-sidebar': hasSidebar }">
    <div class="container">
      <p class="message">
        Liberado bajo la <a :href="LICENSE_URL">Licencia MIT</a>.
      </p>
      <p class="copyright">
        <template v-for="(link, index) in footerLinks" :key="link.to">
          <template v-if="index > 0"> · </template>
          <NuxtLink :to="link.to" :prefetch="false">{{ link.title }}</NuxtLink>
        </template>
      </p>
    </div>
  </footer>
</template>

<style scoped>
.VPFooter {
  position: relative;
  z-index: var(--vp-z-index-footer);
  border-top: 1px solid var(--vp-c-gutter);
  padding: 32px 24px;
  background-color: var(--vp-c-bg);
}

.VPFooter :deep(a) {
  text-decoration-line: underline;
  text-underline-offset: 2px;
  transition: color 0.25s;
}

.VPFooter :deep(a:hover) {
  color: var(--vp-c-text-1);
}

@media (min-width: 768px) {
  .VPFooter {
    padding: 32px;
  }
}

@media (min-width: 960px) {
  .VPFooter.has-sidebar {
    margin-left: var(--vp-sidebar-width);
  }
}

@media (min-width: 1440px) {
  .VPFooter.has-sidebar {
    padding-right: calc((100vw - var(--vp-layout-max-width)) / 2 + 32px);
    margin-left: calc(
      (100vw - var(--vp-layout-max-width)) / 2 + var(--vp-sidebar-width)
    );
  }
}

.container {
  margin: 0 auto;
  max-width: var(--vp-layout-max-width);
  text-align: center;
}

.message,
.copyright {
  line-height: 24px;
  font-size: 14px;
  font-weight: 500;
  color: var(--vp-c-text-2);
}
</style>
