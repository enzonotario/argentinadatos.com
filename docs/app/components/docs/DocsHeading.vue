<script setup lang="ts">
defineProps<{ as: 'h1' | 'h2' | 'h3'; id: string; title: string }>()
</script>

<template>
  <component :is="as" :id="id" tabindex="-1"
    >{{ title
    }}<a
      class="header-anchor"
      :href="`#${id}`"
      :aria-label="`Enlace a ${title}`"
      >&#8203;</a
    ></component
  >
</template>
