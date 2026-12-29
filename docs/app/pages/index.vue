<script setup lang="ts">
// Temporary home page; replaced when the home page is ported.
useDocsSeo({
  title: 'ArgentinaDatos',
  description:
    'API pública de datos de Argentina: cotizaciones, finanzas, congreso y más. JSON sin autenticación.',
  path: '/',
})
</script>

<template>
  <section
    class="relative mx-auto max-w-2xl px-6 py-16 text-center"
    data-placeholder="home"
  >
    <img
      src="/assets/logo.webp"
      alt="ArgentinaDatos"
      width="96"
      height="96"
      class="mx-auto mb-6 size-24"
    />
    <h1 class="text-4xl font-bold tracking-tight text-[var(--vp-c-text-1)]">
      ArgentinaDatos
    </h1>
    <p class="mt-4 text-lg text-[var(--vp-c-text-2)]">
      API pública de datos de Argentina: cotizaciones, finanzas, congreso y más.
      JSON sin autenticación.
    </p>
    <div class="mt-8 flex justify-center gap-3">
      <NuxtLink to="/docs" class="button button-primary rounded-full px-5"
        >Ver documentación</NuxtLink
      >
    </div>
  </section>
</template>
