<script setup lang="ts">
import type { NuxtError } from '#app'
import { es } from '@nuxt/ui/locale'

const props = defineProps<{ error: NuxtError }>()

const notFound = computed(() => props.error.statusCode === 404)
const title = computed(() =>
  notFound.value ? 'Página no encontrada' : 'Ocurrió un error',
)

useHead({ title: () => title.value })
</script>

<template>
  <UApp :locale="es">
    <NuxtLayout name="docs" error>
      <div class="NotFound">
        <p class="code">{{ error.statusCode }}</p>
        <h1 class="title">{{ title }}</h1>
        <div class="divider" />
        <blockquote class="quote">
          {{
            notFound
              ? 'La página que buscás no existe o fue movida.'
              : 'No pudimos cargar esta página. Intentá nuevamente más tarde.'
          }}
        </blockquote>
        <div class="action">
          <a
            class="link"
            href="/docs"
            @click.prevent="clearError({ redirect: '/docs' })"
            >Ir a la documentación</a
          >
        </div>
      </div>
    </NuxtLayout>
  </UApp>
</template>

<style scoped>
.NotFound {
  position: relative;
  padding: 64px 24px 96px;
  text-align: center;
}

@media (min-width: 768px) {
  .NotFound {
    padding: 96px 32px 168px;
  }
}

.code {
  line-height: 64px;
  font-size: 64px;
  font-weight: 600;
}

.title {
  padding-top: 12px;
  letter-spacing: 2px;
  line-height: 20px;
  font-size: 20px;
  font-weight: 700;
}

.divider {
  margin: 24px auto 18px;
  width: 64px;
  height: 1px;
  background-color: var(--vp-c-divider);
}

.quote {
  margin: 0 auto;
  max-width: 256px;
  font-size: 14px;
  font-weight: 500;
  color: var(--vp-c-text-2);
}

.action {
  padding-top: 20px;
}

.link {
  display: inline-block;
  border: 1px solid var(--vp-c-brand-1);
  border-radius: 16px;
  padding: 3px 16px;
  font-size: 14px;
  font-weight: 500;
  color: var(--vp-c-brand-1);
  transition:
    border-color 0.25s,
    color 0.25s;
}

.link:hover {
  border-color: var(--vp-c-brand-2);
  color: var(--vp-c-brand-2);
}
</style>
