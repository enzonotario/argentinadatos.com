<script setup lang="ts">
import { createOpenApiSpec, OAInfo, OAServers } from 'v-openapi'
import type { OpenApiSpec } from '#shared/openapi/sliceSpec'
import { GITHUB_URL, INTRO_DATA_URL, SITE_NAME } from '#shared/site'

type OpenApiDocument = NonNullable<
  NonNullable<Parameters<typeof createOpenApiSpec>[0]>['originalSpec']
>

const intro = await useDocsData<OpenApiSpec>(INTRO_DATA_URL)
const spec = structuredClone(toRaw(intro))
const openapi = markRaw(
  createOpenApiSpec({
    spec: spec as unknown as OpenApiDocument,
    originalSpec: spec as unknown as OpenApiDocument,
  }),
)

// The page only holds a slice, so the full document is fetched on demand.
let fullSpecLoaded = false
async function onDownloadClick(event: MouseEvent) {
  if (fullSpecLoaded) return
  const button = (event.target as Element | null)?.closest<HTMLElement>(
    '.download-button',
  )
  if (!button) return

  event.preventDefault()
  event.stopPropagation()
  try {
    const response = await fetch('/openapi.json')
    if (!response.ok) throw new Error(response.statusText)
    openapi.setOriginalSpec(await response.json())
    fullSpecLoaded = true
    button.click()
  } catch {
    window.location.assign('/openapi.json')
  }
}

useDocsSeo({
  title: SITE_NAME,
  description:
    'API para obtener información actualizada sobre diferentes datos de Argentina.',
  path: '/docs/',
})
</script>

<template>
  <div @click.capture="onDownloadClick">
    <OAInfo :openapi="openapi" />

    <div class="flex justify-center items-center gap-3">
      <a
        :href="GITHUB_URL"
        target="_blank"
        class="flex justify-center items-center gap-1 h-[32px] px-4 bg-black !text-white hover:bg-gray-800 dark:bg-white dark:!text-black dark:hover:bg-gray-100 dark:hover:!text-black rounded-full !no-underline !font-bold"
      >
        <UIcon mode="svg" name="i-mdi-github" class="w-5 h-5" />
        Ver en GitHub
      </a>
      <iframe
        src="https://github.com/sponsors/enzonotario/button"
        title="Sponsor enzonotario"
        height="32"
        width="114"
        style="border: 0; border-radius: 9999px"
      />
    </div>

    <OAServers :spec="spec" />

    <h2 id="aviso-legal" tabindex="-1">
      Aviso Legal<a
        class="header-anchor"
        href="#aviso-legal"
        aria-label="Enlace a Aviso Legal"
        >&#8203;</a
      >
    </h2>
    <p>
      ArgentinaDatos.com es un proyecto de código abierto que brinda datos de
      fuentes públicas. Para más información, consulta la sección de
      <NuxtLink to="/docs/legal">Aviso Legal</NuxtLink>. El tratamiento de datos
      de conexión está en <NuxtLink to="/docs/privacidad">Privacidad</NuxtLink>.
    </p>

    <h2 id="sponsors" tabindex="-1">
      Sponsors<a
        class="header-anchor"
        href="#sponsors"
        aria-label="Enlace a Sponsors"
        >&#8203;</a
      >
    </h2>
    <!-- Placeholder for the sponsors avatars. -->
    <p>
      Conocé a quienes apoyan el proyecto en la página de
      <NuxtLink to="/docs/sponsors">Sponsors</NuxtLink>.
    </p>
  </div>
</template>
