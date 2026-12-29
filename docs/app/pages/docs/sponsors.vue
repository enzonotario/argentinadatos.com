<script setup lang="ts">
import { SITE_URL } from '#shared/site'

const title = 'Sponsors de ArgentinaDatos'
const description =
  'Conocé a las personas y organizaciones que apoyan ArgentinaDatos y enterate cómo colaborar.'
const image = `${SITE_URL}/assets/og.png`
const url = `${SITE_URL}/docs/sponsors`

useDocsSeo({ title, description, path: '/docs/sponsors' })

useHead({
  meta: [
    {
      name: 'keywords',
      content:
        'argentinadatos, sponsors, patrocinadores, cafecito, github sponsors, donaciones',
    },
    { property: 'og:image', content: image },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:url', content: url },
    { property: 'og:site_name', content: 'ArgentinaDatos.com' },
    { property: 'og:type', content: 'website' },
    { property: 'og:locale', content: 'es_AR' },
    { property: 'twitter:card', content: 'summary_large_image' },
    {
      property: 'twitter:description',
      content:
        'Sponsors de ArgentinaDatos: agradecimientos y formas de apoyo (Organizaciones, Individuales, Cafecitos).',
    },
    { property: 'twitter:title', content: title },
    { property: 'twitter:site', content: '@argentinadatos' },
    { property: 'twitter:creator', content: '@enzonotario_' },
    { property: 'twitter:image', content: image },
    { property: 'twitter:url', content: url },
  ],
})
</script>

<template>
  <div>
    <DocsHeading as="h1" id="sponsors" title="Sponsors" />

    <p>
      Tu apoyo ayuda a mantener tanto ArgentinaDatos.com como DolarApi.com en
      funcionamiento y a seguir mejorando los servicios. ¡Gracias a quienes ya
      se sumaron!
    </p>

    <SponsorsCta />

    <DocsHeading as="h2" id="organizaciones" title="Organizaciones" />

    <p>Estas organizaciones están apoyando el desarrollo de este proyecto:</p>

    <SponsorsOrganizations />

    <DocsHeading as="h2" id="individuales" title="Individuales" />

    <p>
      Agradecimiento especial a quienes apoyan el proyecto de forma individual:
    </p>

    <SponsorsIndividuals />
  </div>
</template>
