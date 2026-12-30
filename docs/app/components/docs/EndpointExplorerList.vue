<script setup lang="ts">
import type { ExplorerSection } from '#shared/endpointExplorer'
import { operationRoute } from '#shared/site'

withDefaults(
  defineProps<{ sections: ExplorerSection[]; heading?: 'h3' | 'h4' }>(),
  { heading: 'h3' },
)
</script>

<template>
  <div class="EndpointExplorerList">
    <div
      v-for="section in sections"
      :key="section.path.join('/')"
      class="section"
    >
      <component :is="heading" v-if="section.path.length" class="heading">
        {{ section.path.join(' · ') }}
      </component>
      <ul class="entries">
        <li
          v-for="entry in section.entries"
          :key="entry.type === 'operation' ? entry.operationId : entry.to"
        >
          <NuxtLink
            v-if="entry.type === 'operation'"
            class="entry group/oaOperationLink"
            :to="operationRoute(entry.operationId)"
            :prefetch="false"
            :title="entry.path"
          >
            <span
              class="OASidebarItem-badge method"
              :class="`OAMethodBadge--${entry.method.toLowerCase()}`"
              >{{ entry.method }}</span
            >
            <span class="text">
              <span class="title">{{ entry.title }}</span>
              <span class="path">{{ entry.path }}</span>
            </span>
          </NuxtLink>
          <DocsLink v-else class="entry" :to="entry.to">
            <UIcon
              v-if="entry.icon"
              mode="svg"
              :name="entry.icon"
              class="link-icon"
              aria-hidden="true"
            />
            <span class="text">
              <span class="title">{{ entry.title }}</span>
              <span class="path">{{ entry.to }}</span>
            </span>
            <UIcon
              mode="svg"
              name="i-mdi-open-in-new"
              class="external-icon"
              aria-hidden="true"
            />
            <span class="visually-hidden">(se abre en una pestaña nueva)</span>
          </DocsLink>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.EndpointExplorerList {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.heading {
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
  color: var(--vp-c-text-2);
}

.entries {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr));
  gap: 8px;
}

.entries li {
  min-width: 0;
}

.entry {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 100%;
  padding: 8px 12px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background-color: var(--vp-c-bg);
  transition: border-color 0.25s;
}

.entry:hover {
  border-color: var(--vp-c-brand-1);
}

.entry:hover .title {
  color: var(--vp-c-brand-1);
}

.entry:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.method {
  flex-shrink: 0;
  font-weight: 600;
}

.link-icon,
.external-icon {
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  color: var(--vp-c-text-2);
}

.external-icon {
  width: 16px;
  height: 16px;
  margin-left: auto;
}

.text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.title {
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  color: var(--vp-c-text-1);
  transition: color 0.25s;
}

.path {
  overflow: hidden;
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
  line-height: 18px;
  color: var(--vp-c-text-2);
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
