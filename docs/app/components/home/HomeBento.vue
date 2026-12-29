<script setup lang="ts">
import { GITHUB_URL } from '#shared/site'

defineProps<{ visible: boolean }>()

const github = (href: string, project: string) => ({
  href,
  icon: 'i-mdi-github',
  ariaLabel: `${project} en GitHub`,
})
</script>

<template>
  <section class="bento-section">
    <div class="bento-grid">
      <HomeBentoCard
        title="API Pública"
        icon="i-mdi-code-json"
        size="lg"
        :visible="visible"
        decoration
        :primary="{
          href: '/docs',
          icon: 'i-mdi-book-open-variant',
          label: 'Documentación',
        }"
        :secondary="{ href: GITHUB_URL, icon: 'i-mdi-github', label: 'GitHub' }"
      >
        API desarrollada en
        <a
          href="https://es.js.org/?ref=argentinadatos.com"
          target="_blank"
          rel="noreferrer"
          >EsJS</a
        >
        para acceder a datos de Argentina de forma gratuita y sin límites.
      </HomeBentoCard>

      <HomeBentoCard
        title="Dashboard"
        icon="i-mdi-view-dashboard-outline"
        size="md"
        badge="Nuevo"
        :visible="visible"
        decoration
        :primary="{
          href: 'https://dashboard.argentinadatos.com/',
          icon: 'i-mdi-open-in-new',
          label: 'Explorar',
        }"
        :secondary="
          github(
            'https://github.com/enzonotario/dashboard.argentinadatos.com',
            'Dashboard',
          )
        "
      >
        Economía, mercados, gobierno y más en un solo tablero
      </HomeBentoCard>

      <HomeBentoCard
        title="Senadores"
        icon="i-mdi-account-group"
        size="md"
        :visible="visible"
        :primary="{
          href: 'https://senadores.argentinadatos.com/',
          icon: 'i-mdi-open-in-new',
          label: 'Ver',
        }"
        :secondary="
          github('https://github.com/ferminrp/senadores', 'Senadores')
        "
      >
        Votaciones del Senado de la Nación
      </HomeBentoCard>

      <HomeBentoCard
        title="Diputados"
        icon="i-mdi-account-multiple"
        size="md"
        :visible="visible"
        :primary="{
          href: 'https://diputados.argentinadatos.com/',
          icon: 'i-mdi-open-in-new',
          label: 'Ver',
        }"
        :secondary="
          github('https://github.com/enzonotario/diputados', 'Diputados')
        "
      >
        Votaciones de la Cámara de Diputados
      </HomeBentoCard>
    </div>
  </section>
</template>

<style scoped>
.bento-section {
  padding: 2rem 0;
}

.bento-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  grid-template-rows: auto auto;
  gap: 1.25rem;
}

@media (max-width: 900px) {
  .bento-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 600px) {
  .bento-grid {
    grid-template-columns: 1fr;
  }
}

.bento-card:nth-child(1) {
  transition-delay: 0.1s;
}
.bento-card:nth-child(2) {
  transition-delay: 0.2s;
}
.bento-card:nth-child(3) {
  transition-delay: 0.3s;
}
.bento-card:nth-child(4) {
  transition-delay: 0.4s;
}
</style>
