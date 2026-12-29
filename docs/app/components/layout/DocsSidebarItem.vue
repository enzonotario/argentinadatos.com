<script setup lang="ts">
import type { NavItem } from '#shared/navigation'

const props = defineProps<{ item: NavItem; depth: number }>()
const { currentPath, activeGroups } =
  inject<ReturnType<typeof useDocsNavigation>>('docsNavigation')!

const group = computed(() =>
  props.item.type === 'group' ? props.item : undefined,
)
const leaf = computed(() =>
  props.item.type === 'group' ? undefined : props.item,
)
const to = computed(() => (leaf.value ? entryLink(leaf.value) : ''))
const isActive = computed(
  () => Boolean(leaf.value) && currentPath.value === to.value,
)
const hasActive = computed(() =>
  group.value ? activeGroups.value.has(group.value) : isActive.value,
)
const collapsible = computed(() => group.value?.collapsed != null)
const userCollapsed = ref<boolean>()

watch(hasActive, active => {
  if (active) userCollapsed.value = undefined
})

const collapsed = computed(
  () =>
    collapsible.value &&
    (userCollapsed.value ??
      (Boolean(group.value?.collapsed) && !hasActive.value)),
)

function toggle() {
  if (collapsible.value) userCollapsed.value = !collapsed.value
}

const textTag = computed(() =>
  group.value && props.depth + 2 < 7 ? `h${props.depth + 2}` : 'p',
)
</script>

<template>
  <component
    :is="group ? 'section' : 'div'"
    class="VPSidebarItem"
    :class="[
      `level-${depth}`,
      {
        collapsible,
        collapsed,
        'is-link': Boolean(leaf),
        'is-active': isActive,
        'has-active': hasActive,
      },
    ]"
  >
    <div
      v-if="item.title"
      class="item"
      :role="collapsible ? 'button' : undefined"
      :tabindex="collapsible ? 0 : undefined"
      :aria-expanded="collapsible ? !collapsed : undefined"
      @click="group && toggle()"
      @keydown.enter="group && toggle()"
    >
      <div class="indicator" />
      <DocsLink
        v-if="leaf"
        class="link"
        :to="to"
        :aria-current="isActive ? 'page' : undefined"
      >
        <p class="text"><DocsSidebarLabel :item="leaf" /></p>
      </DocsLink>
      <component :is="textTag" v-else class="text">{{ item.title }}</component>
      <div v-if="collapsible" class="caret" aria-hidden="true">
        <span class="vpi-chevron-right caret-icon" />
      </div>
    </div>

    <div v-if="group" class="items">
      <DocsSidebarItem
        v-for="(child, index) in group.items"
        :key="index"
        :item="child"
        :depth="depth + 1"
      />
    </div>
  </component>
</template>

<style scoped>
.VPSidebarItem.level-0 {
  padding-bottom: 24px;
}

.VPSidebarItem.collapsed.level-0 {
  padding-bottom: 10px;
}

.item {
  position: relative;
  display: flex;
  width: 100%;
}

.VPSidebarItem.collapsible > .item {
  cursor: pointer;
}

.indicator {
  position: absolute;
  top: 6px;
  bottom: 6px;
  left: -17px;
  width: 2px;
  border-radius: 2px;
  transition: background-color 0.25s;
}

.VPSidebarItem.level-2.is-active > .item > .indicator,
.VPSidebarItem.level-3.is-active > .item > .indicator,
.VPSidebarItem.level-4.is-active > .item > .indicator,
.VPSidebarItem.level-5.is-active > .item > .indicator {
  background-color: var(--vp-c-brand-1);
}

.link {
  display: flex;
  align-items: center;
  flex-grow: 1;
}

.text {
  flex-grow: 1;
  padding: 4px 0;
  line-height: 24px;
  font-size: 14px;
  transition: color 0.25s;
}

.VPSidebarItem.level-0 .text {
  font-weight: 700;
  color: var(--vp-c-text-1);
}

.VPSidebarItem.level-1 .text,
.VPSidebarItem.level-2 .text,
.VPSidebarItem.level-3 .text,
.VPSidebarItem.level-4 .text,
.VPSidebarItem.level-5 .text {
  font-weight: 500;
  color: var(--vp-c-text-2);
}

.VPSidebarItem.level-0.is-link > .item > .link:hover .text,
.VPSidebarItem.level-1.is-link > .item > .link:hover .text,
.VPSidebarItem.level-2.is-link > .item > .link:hover .text,
.VPSidebarItem.level-3.is-link > .item > .link:hover .text,
.VPSidebarItem.level-4.is-link > .item > .link:hover .text,
.VPSidebarItem.level-5.is-link > .item > .link:hover .text {
  color: var(--vp-c-brand-1);
}

.VPSidebarItem.level-0.has-active > .item > .text,
.VPSidebarItem.level-1.has-active > .item > .text,
.VPSidebarItem.level-2.has-active > .item > .text,
.VPSidebarItem.level-3.has-active > .item > .text,
.VPSidebarItem.level-4.has-active > .item > .text,
.VPSidebarItem.level-5.has-active > .item > .text,
.VPSidebarItem.level-0.has-active > .item > .link > .text,
.VPSidebarItem.level-1.has-active > .item > .link > .text,
.VPSidebarItem.level-2.has-active > .item > .link > .text,
.VPSidebarItem.level-3.has-active > .item > .link > .text,
.VPSidebarItem.level-4.has-active > .item > .link > .text,
.VPSidebarItem.level-5.has-active > .item > .link > .text {
  color: var(--vp-c-text-1);
}

.VPSidebarItem.level-0.is-active > .item .link > .text,
.VPSidebarItem.level-1.is-active > .item .link > .text,
.VPSidebarItem.level-2.is-active > .item .link > .text,
.VPSidebarItem.level-3.is-active > .item .link > .text,
.VPSidebarItem.level-4.is-active > .item .link > .text,
.VPSidebarItem.level-5.is-active > .item .link > .text {
  color: var(--vp-c-brand-1);
}

.caret {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-right: -7px;
  width: 32px;
  height: 32px;
  color: var(--vp-c-text-3);
  cursor: pointer;
  transition: color 0.25s;
  flex-shrink: 0;
}

.item:hover .caret {
  color: var(--vp-c-text-2);
}

.item:hover .caret:hover {
  color: var(--vp-c-text-1);
}

.caret-icon {
  font-size: 18px;
  /*rtl:ignore*/
  transform: rotate(90deg);
  transition: transform 0.25s;
}

.VPSidebarItem.collapsed .caret-icon {
  transform: rotate(0) /*rtl:rotate(180deg)*/;
}

.VPSidebarItem.level-1 .items,
.VPSidebarItem.level-2 .items,
.VPSidebarItem.level-3 .items,
.VPSidebarItem.level-4 .items,
.VPSidebarItem.level-5 .items {
  border-left: 1px solid var(--vp-c-divider);
  padding-left: 16px;
}

.VPSidebarItem.collapsed .items {
  display: none;
}
</style>
