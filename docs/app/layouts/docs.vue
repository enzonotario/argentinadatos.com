<script setup lang="ts">
const props = defineProps<{ error?: boolean }>()

const route = useRoute()
const { layout, hasSidebar: routeHasSidebar } = useDocsNavigation()

const home = computed(() => !props.error && layout.value.layout === 'home')
const hasSidebar = computed(() => !props.error && routeHasSidebar.value)
const sidebarOpen = ref(false)
const scrollY = ref(0)

watch(
  () => route.path,
  () => (sidebarOpen.value = false),
)

watch(sidebarOpen, open => {
  document.body.style.overflow = open ? 'hidden' : ''
})

function onScroll() {
  scrollY.value = window.scrollY
}

function onKeyup(event: KeyboardEvent) {
  if (event.key === 'Escape') sidebarOpen.value = false
}

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('keyup', onKeyup)
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('keyup', onKeyup)
})
</script>

<template>
  <div class="Layout">
    <div class="pointer-events-none fixed h-px w-full" aria-hidden="true">
      <div class="hero-container">
        <div class="hero-grid-mask" />
        <div class="hero-overlay" />
      </div>
    </div>

    <DocsSkipLink />
    <DocsBackdrop
      class="backdrop"
      :show="sidebarOpen"
      @click="sidebarOpen = false"
    />
    <DocsNav :has-sidebar="hasSidebar" :home="home" :scroll-y="scrollY" />
    <DocsLocalNav
      v-if="!home"
      :has-sidebar="hasSidebar"
      :open="sidebarOpen"
      :scroll-y="scrollY"
      @open-menu="sidebarOpen = true"
    />
    <DocsSidebar v-if="hasSidebar" :open="sidebarOpen" />

    <DocsContent :has-sidebar="hasSidebar" :home="home">
      <slot v-if="home || error" />
      <DocsDoc v-else :has-sidebar="hasSidebar">
        <slot />
      </DocsDoc>
    </DocsContent>

    <DocsFooter :has-sidebar="hasSidebar" />
    <!-- DonateBanner goes here once ported. -->
  </div>
</template>

<style scoped>
.Layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.hero-container {
  position: relative;
  height: 100vh;
  width: 100vw;
  background-color: white;
}

.hero-grid-mask {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  top: 0;
  background-image:
    linear-gradient(to right, rgba(117, 170, 219, 0.08) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(117, 170, 219, 0.08) 1px, transparent 1px);
  background-size: 10px 20px;
  -webkit-mask-image: radial-gradient(
    ellipse 80% 50% at 50% 0%,
    #000 70%,
    transparent 110%
  );
  mask-image: radial-gradient(
    ellipse 80% 50% at 50% 0%,
    #000 70%,
    transparent 110%
  );
}

.hero-overlay {
  position: absolute;
  inset: 0;
  z-index: -1;
  background: linear-gradient(
    180deg,
    rgba(117, 170, 219, 0.12) 0%,
    rgba(255, 255, 255, 0.07) 33%,
    rgba(117, 170, 219, 0.12) 66%
  );
  -webkit-mask-image: radial-gradient(
    ellipse 80% 50% at 50% 0%,
    #000 70%,
    transparent 110%
  );
  mask-image: radial-gradient(
    ellipse 80% 50% at 50% 0%,
    #000 70%,
    transparent 110%
  );
  pointer-events: none;
}

.dark .hero-container {
  background-color: var(--vp-c-bg);
}

.dark .hero-grid-mask {
  background-image:
    linear-gradient(to right, rgba(117, 170, 219, 0.05) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(117, 170, 219, 0.05) 1px, transparent 1px);
}

.dark .hero-overlay {
  background: linear-gradient(
    180deg,
    rgba(117, 170, 219, 0.08) 0%,
    rgba(255, 255, 255, 0.04) 33%,
    rgba(117, 170, 219, 0.08) 66%
  );
}
</style>
