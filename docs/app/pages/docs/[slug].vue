<script setup lang="ts">
import type { MDCRoot } from '@nuxtjs/mdc'
import { contentDataUrl } from '#shared/site'
import DocsContentLink from '~/components/docs/DocsContentLink.vue'

const route = useRoute()
const slug = String(route.params.slug ?? '')

if (!hasContent(slug)) throw notFoundError()

const page = await useDocsData<{
  title: string
  description: string
  body: MDCRoot
}>(contentDataUrl(slug))

useDocsSeo({
  title: page.title,
  description: page.description,
  path: `/docs/${slug}`,
})

const components = { a: DocsContentLink }
</script>

<template>
  <MDCRenderer :body="page.body" :components="components" tag="div" />
</template>
