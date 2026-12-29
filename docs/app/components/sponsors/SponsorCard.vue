<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    profile: string
    /** Optionally forces a platform, e.g. 'github'. */
    type?: string
  }>(),
  { type: '' },
)

interface GitHubProfile {
  login?: string
  name?: string | null
  avatar_url?: string
  html_url?: string
}

const normalizedProfile = computed(() => (props.profile || '').trim())

function parseUrl(value: string): URL | undefined {
  if (!value.startsWith('http://') && !value.startsWith('https://')) return
  try {
    return new URL(value)
  } catch {}
}

const host = computed(
  () => parseUrl(normalizedProfile.value)?.hostname.toLowerCase() ?? '',
)

const isGithub = computed(() => {
  if (
    props.type === 'github' ||
    normalizedProfile.value.startsWith('https://github.com')
  )
    return true
  if (props.type) return false
  return host.value.includes('github.com')
})

const platform = computed(() => {
  if (isGithub.value) return 'github'
  const p = normalizedProfile.value
  if (!p) return 'cafecito'
  if (host.value.includes('twitter.com') || host.value.includes('x.com'))
    return 'twitter'
  if (host.value.includes('cafecito.app')) return 'cafecito'
  if (p.startsWith('@')) return 'twitter'
  return 'cafecito'
})

const username = computed(() => {
  const p = normalizedProfile.value
  if (!p) return ''
  const url = parseUrl(p)
  if (url) {
    const seg = url.pathname.split('/').filter(Boolean)
    return (seg[0] || '').replace(/^@/, '')
  }
  return p.replace(/^@/, '')
})

const loading = ref(false)
const error = ref('')
const data = ref<GitHubProfile | null>(null)

onMounted(async () => {
  if (platform.value !== 'github') return

  const user = username.value
  loading.value = true
  if (!user) {
    loading.value = false
    error.value = 'Usuario inválido'
    return
  }

  try {
    const res = await fetch(
      `https://api.github.com/users/${encodeURIComponent(user)}`,
    )
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    data.value = await res.json()
  } catch {
    error.value = 'No se pudo cargar el perfil'
  } finally {
    loading.value = false
  }
})

const href = computed(() => {
  const user = username.value
  if (!user) return '#'
  if (platform.value === 'github')
    return (
      data.value?.html_url || `https://github.com/${encodeURIComponent(user)}`
    )
  return platform.value === 'twitter'
    ? `https://twitter.com/${encodeURIComponent(user)}`
    : `https://cafecito.app/${encodeURIComponent(user)}`
})

const icon = computed(() =>
  platform.value === 'twitter' ? 'i-mdi-twitter' : 'i-mdi-coffee',
)

const platformLabel = computed(() =>
  platform.value === 'twitter' ? 'Twitter' : 'Cafecito',
)
</script>

<template>
  <a
    :href="href"
    target="_blank"
    rel="noopener noreferrer"
    class="block border rounded-lg p-4 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors no-underline"
  >
    <div class="flex items-center gap-3">
      <div
        class="w-12 h-12 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800 flex items-center justify-center"
      >
        <template v-if="platform === 'github'">
          <img
            v-if="!loading && !error && data?.avatar_url"
            :src="data.avatar_url"
            :alt="data?.login || username"
            class="w-full h-full object-cover"
          />
          <UIcon
            v-else
            mode="svg"
            name="i-mdi-account"
            class="text-gray-400 text-xl"
          />
        </template>
        <UIcon v-else mode="svg" :name="icon" class="text-xl text-gray-500" />
      </div>
      <div class="min-w-0">
        <div class="font-medium text-gray-900 dark:text-gray-100 truncate">
          <template v-if="platform === 'github'">
            <span v-if="!loading && !error && (data?.name || data?.login)">{{
              data?.name || data?.login
            }}</span>
            <span v-else-if="loading">Cargando…</span>
            <span v-else>{{ username }}</span>
          </template>
          <template v-else>
            <span v-if="username">@{{ username }}</span>
            <span v-else>Perfil</span>
          </template>
        </div>
        <div class="text-xs text-gray-600 dark:text-gray-400 truncate">
          <template v-if="platform === 'github'">
            <span v-if="!loading && !error && data?.login"
              >@{{ data.login }}</span
            >
            <span v-else-if="error">{{ error }}</span>
            <span v-else>&nbsp;</span>
          </template>
          <template v-else>
            {{ platformLabel }}
          </template>
        </div>
      </div>
    </div>
  </a>
</template>
