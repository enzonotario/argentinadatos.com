<script setup lang="ts">
import type { NavLink, NavOperation } from '#shared/navigation'

defineProps<{ item: NavLink | NavOperation }>()
</script>

<template>
  <span
    v-if="item.type === 'operation'"
    class="OASidebarItem group/oaOperationLink"
  >
    <span
      class="OASidebarItem-badge"
      :class="`OAMethodBadge--${item.method.toLowerCase()}`"
      >{{ item.method }}</span
    >
    <span class="OASidebarItem-text text">{{ item.title }}</span>
  </span>
  <span v-else class="OASidebarItem">
    <UIcon
      v-if="item.icon"
      mode="svg"
      :name="item.icon"
      class="h-5 w-5 shrink-0"
    />
    <span class="OASidebarItem-text">{{ item.title }}</span>
  </span>
</template>
