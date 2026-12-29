<script setup lang="ts">
import { isExternalLink } from '#shared/navigation'

const props = defineProps<{ to: string }>()
const external = computed(() => isExternalLink(props.to))
</script>

<template>
  <a
    v-if="external"
    class="VPLink link vp-external-link-icon"
    :href="to"
    target="_blank"
    rel="noreferrer"
    ><slot
  /></a>
  <NuxtLink v-else class="VPLink link" :to="to" :prefetch="false"
    ><slot
  /></NuxtLink>
</template>
