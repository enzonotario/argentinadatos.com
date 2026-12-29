<script setup lang="ts">
import { homeSeo } from '#shared/homeSeo'

useHead({
  title: homeSeo.title,
  link: [{ rel: 'canonical', href: homeSeo.canonical }],
  meta: homeSeo.meta,
  script: homeSeo.jsonLd.map(block => ({
    key: `json-ld-${block['@type']}`,
    type: 'application/ld+json',
    innerHTML: JSON.stringify(block),
  })),
})

const isVisible = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

onMounted(() => {
  timer = setTimeout(() => (isVisible.value = true), 100)
})

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="VPHome">
    <div class="vp-doc container">
      <div style="position: relative">
        <div>
          <div class="home-container">
            <HomeHero :visible="isVisible" />
            <HomeBento :visible="isVisible" />
            <HomeFooterSection />
          </div>
          <HomeOverview />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.VPHome {
  margin-bottom: 96px;
}

@media (min-width: 768px) {
  .VPHome {
    margin-bottom: 128px;
  }
}

.container {
  margin: auto;
  width: 100%;
  max-width: 1280px;
  padding: 0 24px;
}

@media (min-width: 640px) {
  .container {
    padding: 0 48px;
  }
}

@media (min-width: 960px) {
  .container {
    width: 100%;
    padding: 0 64px;
  }
}

.home-container {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
}

@media (min-width: 40rem) {
  .home-container {
    padding-inline: 1.5rem;
  }
}
</style>
