<script setup lang="ts">
import type { StaticLink } from '#shared/navigation'

const props = defineProps<{ link: StaticLink }>()
const { currentPath } = useDocsNavigation()
</script>

<template>
  <NuxtLink
    class="VPLink link VPNavBarMenuLink"
    :class="{ active: currentPath === props.link.to }"
    :to="link.to"
    tabindex="0"
  >
    <span>{{ link.title }}</span>
  </NuxtLink>
</template>

<style scoped>
.VPNavBarMenuLink {
  display: flex;
  align-items: center;
  padding: 0 12px;
  line-height: var(--vp-nav-height);
  font-size: 14px;
  font-weight: 500;
  color: var(--vp-c-text-1);
  transition: color 0.25s;
}

.VPNavBarMenuLink.active {
  color: var(--vp-c-brand-1);
}

.VPNavBarMenuLink:hover {
  color: var(--vp-c-brand-1);
}
</style>
