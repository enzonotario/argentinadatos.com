<script setup lang="ts">
import { GITHUB_URL } from '#shared/site'

const githubStars = ref<number | null>(null)

onMounted(async () => {
  try {
    const response = await fetch(
      'https://api.github.com/repos/enzonotario/argentinadatos.com',
    )
    const data = await response.json()
    githubStars.value = data.stargazers_count ?? null
  } catch {}
})
</script>

<template>
  <div class="flex items-center px-2">
    <a
      :href="GITHUB_URL"
      target="_blank"
      rel="noopener noreferrer"
      class="inline-flex items-center px-2.5 py-0.5 space-x-1 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 text-sm font-medium rounded border border-gray-300 dark:border-gray-700 hover:bg-gray-200 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
    >
      <UIcon mode="svg" name="i-mdi-star-outline" class="w-5 h-5" />

      <span class="hidden sm:block">Stars: </span>
      <span>{{ githubStars }}</span>
    </a>
  </div>
</template>
