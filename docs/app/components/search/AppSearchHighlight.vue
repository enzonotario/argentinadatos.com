<script setup lang="ts">
import type { HighlightSegment } from '#shared/search/engine'

defineProps<{ segments: HighlightSegment[] }>()
</script>

<template>
  <template v-for="(segment, index) in segments" :key="index"
    ><mark v-if="segment.match" class="AppSearchHighlight">{{
      segment.text
    }}</mark
    ><template v-else>{{ segment.text }}</template></template
  >
</template>
