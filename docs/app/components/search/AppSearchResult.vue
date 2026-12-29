<script setup lang="ts">
import type { SearchHit } from '#shared/search/engine'

defineProps<{ hit: SearchHit }>()
</script>

<template>
  <span class="AppSearchHit">
    <span class="AppSearchHit-leading" aria-hidden="true">
      <span
        v-if="hit.document.kind === 'operation'"
        class="AppSearchHit-method"
        :class="`OAMethodBadge--${hit.document.method.toLowerCase()}`"
        >{{ hit.document.method }}</span
      >
      <span
        v-else
        class="AppSearchHit-page"
        :class="
          hit.document.to.includes('#') ? 'vpi-align-left' : 'vpi-layout-list'
        "
      />
    </span>
    <span class="AppSearchHit-content">
      <span class="AppSearchHit-head">
        <span class="AppSearchHit-title">
          <span v-if="hit.document.kind === 'operation'" class="sr-only"
            >{{ hit.document.method }}
          </span>
          <AppSearchHighlight :segments="hit.title" />
        </span>
        <span class="AppSearchHit-group">{{ hit.document.group }}</span>
      </span>
      <span v-if="hit.path" class="AppSearchHit-path">
        <AppSearchHighlight :segments="hit.path" />
      </span>
      <span v-else class="AppSearchHit-path">{{ hit.document.to }}</span>
      <span v-if="hit.context" class="AppSearchHit-context">
        <span class="AppSearchHit-contextLabel">{{ hit.context.label }}:</span>
        {{ ' ' }}<AppSearchHighlight :segments="hit.context.segments" />
      </span>
    </span>
    <span class="vpi-corner-down-left AppSearchHit-enter" aria-hidden="true" />
  </span>
</template>
