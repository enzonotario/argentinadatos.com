<script setup lang="ts">
const props = defineProps<{ href?: string }>()

const SITE_ORIGIN = /^https?:\/\/(?:www\.)?argentinadatos\.com(?=\/)/

const target = computed(() => props.href?.replace(SITE_ORIGIN, ''))
const internal = computed(() =>
  Boolean(target.value?.startsWith('/') && !target.value.startsWith('//')),
)
const external = computed(() => /^https?:\/\//.test(props.href ?? ''))
</script>

<template>
  <NuxtLink v-if="internal" :to="target"><slot /></NuxtLink>
  <a
    v-else
    :href="href"
    :target="external ? '_blank' : undefined"
    :rel="external ? 'noopener noreferrer' : undefined"
    ><slot
  /></a>
</template>
