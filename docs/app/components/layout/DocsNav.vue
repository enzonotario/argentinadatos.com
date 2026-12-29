<script setup lang="ts">
defineProps<{ hasSidebar: boolean; home: boolean; scrollY: number }>()

const route = useRoute()
const screenOpen = ref(false)

watch(
  () => route.path,
  () => (screenOpen.value = false),
)

function onResize() {
  if (window.innerWidth >= 768) screenOpen.value = false
}

watch(screenOpen, open => {
  document.body.style.overflow = open ? 'hidden' : ''
  if (open) window.addEventListener('resize', onResize)
  else window.removeEventListener('resize', onResize)
})
</script>

<template>
  <header class="VPNav">
    <DocsNavBar
      :has-sidebar="hasSidebar"
      :home="home"
      :top="scrollY === 0"
      :screen-open="screenOpen"
      @toggle-screen="screenOpen = !screenOpen"
    />
    <DocsNavScreen :open="screenOpen" @close="screenOpen = false" />
  </header>
</template>

<style scoped>
.VPNav {
  position: relative;
  top: var(--vp-layout-top-height, 0px);
  /*rtl:ignore*/
  left: 0;
  z-index: var(--vp-z-index-nav);
  width: 100%;
  pointer-events: none;
  transition: background-color 0.5s;
}

@media (min-width: 960px) {
  .VPNav {
    position: fixed;
  }
}
</style>
