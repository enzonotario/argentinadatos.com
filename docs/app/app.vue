<script setup lang="ts">
import { es } from '@nuxt/ui/locale'

const { gtagId } = useRuntimeConfig().public

if (gtagId) {
  useHead({
    script: [
      {
        key: 'gtag-src',
        src: `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gtagId)}`,
        async: true,
      },
      {
        key: 'gtag-init',
        innerHTML: `window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', ${JSON.stringify(gtagId)});`,
      },
    ],
  })
}
</script>

<template>
  <UApp :locale="es">
    <NuxtLayout name="docs">
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
