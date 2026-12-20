---
layout: home
title: 'ArgentinaDatos'
description: 'API pública de datos de Argentina: cotizaciones, finanzas, congreso y más. JSON sin autenticación.'
sidebar: false
aside: false
outline: false

head:
  - ['link', { rel: 'canonical', href: 'https://argentinadatos.com/' }]
  - [
      'meta',
      {
        name: 'description',
        content: 'API pública de datos de Argentina: cotizaciones, finanzas, congreso y más. JSON sin autenticación.',
      },
    ]
  - [
      'meta',
      {
        name: 'keywords',
        content: 'ArgentinaDatos api, argentina datos api, cotizaciones argentina, finanzas argentina api, diputados api, open data argentina',
      },
    ]
  - [
      'meta',
      {
        property: 'og:title',
        content: 'ArgentinaDatos — API pública de datos de Argentina',
      },
    ]
  - [
      'meta',
      {
        property: 'og:description',
        content: 'API para obtener información actualizada sobre diferentes datos de Argentina.',
      },
    ]
  - ['meta', { property: 'og:url', content: 'https://argentinadatos.com/' }]
  - ['meta', { property: 'og:site_name', content: 'ArgentinaDatos.com' }]
  - ['meta', { property: 'og:type', content: 'website' }]
  - ['meta', { property: 'og:locale', content: 'es_AR' }]
  - ['meta', { property: 'og:image', content: 'https://argentinadatos.com/assets/og.png' }]
  - [
      'script',
      { type: 'application/ld+json' },
      '{"@context":"https://schema.org","@type":"SoftwareApplication","name":"ArgentinaDatos","applicationCategory":"FinanceApplication","operatingSystem":"Any","description":"API pública de datos de Argentina: cotizaciones, finanzas, congreso y series abiertas en JSON sin autenticación.","url":"https://argentinadatos.com","keywords":"ArgentinaDatos api, cotizaciones argentina, finanzas argentina api, open data argentina","offers":{"@type":"Offer","price":"0","priceCurrency":"USD"},"author":{"@type":"Person","name":"Enzo Notario","url":"https://enzonotario.me"},"sameAs":["https://github.com/enzonotario/argentinadatos.com","https://twitter.com/enzonotario_"]}',
    ]
  - [
      'script',
      { type: 'application/ld+json' },
      '{"@context":"https://schema.org","@type":"Organization","name":"ArgentinaDatos","url":"https://argentinadatos.com","logo":"https://argentinadatos.com/assets/logo.webp","email":"hi@enzonotario.me","sameAs":["https://github.com/enzonotario/argentinadatos.com"],"contactPoint":{"@type":"ContactPoint","contactType":"customer support","email":"hi@enzonotario.me","availableLanguage":["Spanish","es-AR"]},"address":{"@type":"PostalAddress","addressCountry":"AR","addressLocality":"Argentina"}}',
    ]
  - [
      'script',
      { type: 'application/ld+json' },
      '{"@context":"https://schema.org","@type":"Dataset","name":"Datos abiertos de ArgentinaDatos","alternateName":["ArgentinaDatos API","argentinadatos"],"description":"Series públicas de Argentina servidas por ArgentinaDatos: cotizaciones, finanzas, congreso y otros indicadores en JSON, sin autenticación.","url":"https://argentinadatos.com/","identifier":"https://api.argentinadatos.com/","isAccessibleForFree":true,"inLanguage":"es-AR","license":"https://argentinadatos.com/docs/uso.html","creator":{"@type":"Organization","name":"ArgentinaDatos","url":"https://argentinadatos.com","email":"hi@enzonotario.me"},"publisher":{"@type":"Organization","name":"ArgentinaDatos","url":"https://argentinadatos.com","logo":"https://argentinadatos.com/assets/logo.webp"},"keywords":["Argentina","datos abiertos","cotizaciones","finanzas","congreso"],"spatialCoverage":{"@type":"Place","name":"Argentina"},"distribution":[{"@type":"DataDownload","name":"API JSON","encodingFormat":"application/json","contentUrl":"https://api.argentinadatos.com/"}]}',
    ]
---

<script setup>
import Home from '@theme/components/Home.vue'
</script>

<span v-if="false" class="i-mdi-currency-usd i-mdi-code-json i-mdi-chart-areaspline i-mdi-account-group i-mdi-account-multiple i-mdi-book-open-variant i-mdi-github i-mdi-open-in-new i-mdi-heart" />

<Home />

## ArgentinaDatos — API pública de datos de Argentina

ArgentinaDatos expone **datos abiertos de Argentina en JSON** para desarrolladores, dashboards y agentes de IA. No hace falta API key: un `GET` a `https://api.argentinadatos.com/v1/...` alcanza.

### Qué podés consultar

- **Cotizaciones** de dólar y monedas.
- **Finanzas**: plazos fijos, FCI, cauciones ARS/USD y créditos hipotecarios UVA.
- **Congreso**: diputados, senadores y actas.
- Otras series documentadas en el OpenAPI (clima, energía, feriados, etc.).

### Para agentes

1. Leé el contrato en [openapi.json](/openapi.json).
2. Usá el índice [llms.txt](/llms.txt) (incluye *When to use this*).
3. CLI: `npx argentinadatos get /v1/cotizaciones/dolares`.
4. Trust: [About](/docs/about), [Contact](/docs/contact), [Privacy](/docs/privacidad), [Deprecation](/docs/deprecation).

La mayoría de los endpoints son JSON estático actualizado por cron; algunos (como cauciones) ya son dinámicos con caché en el servidor.
