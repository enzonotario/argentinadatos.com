<script setup lang="ts">
const props = withDefaults(defineProps<{ size?: number | string }>(), {
  size: 44,
})

const sizePx = computed(() =>
  typeof props.size === 'number' ? `${props.size}px` : props.size,
)

type SponsorType = 'github' | 'twitter' | 'logo'

interface SponsorEntry {
  type?: SponsorType
  url?: string
  username?: string
  name?: string
  href?: string
  logo?: string
  logoUrl?: string
  img?: string
  image?: string
  logoContain?: boolean
}

interface SponsorItem {
  type: SponsorType
  href: string
  imgSrc: string
  label: string
  alt: string
  logoContain: boolean
}

function isImageUrl(value: string) {
  if (!value) return false
  const lower = value.toLowerCase()
  if (lower.startsWith('data:image/')) return true
  return /(\.png|\.jpg|\.jpeg|\.gif|\.webp|\.svg)(\?.*)?$/.test(lower)
}

function parseUrl(value: string): URL | undefined {
  try {
    return new URL(value)
  } catch {}
}

function userFromUrl(url: URL) {
  return (url.pathname.split('/').filter(Boolean)[0] || '').replace(/^@/, '')
}

function typeFromUrl(url: URL): SponsorType {
  const host = url.hostname.toLowerCase()
  if (host.includes('github.com')) return 'github'
  if (host.includes('twitter.com') || host.includes('x.com')) return 'twitter'
  return 'logo'
}

function profileUrl(type: 'github' | 'twitter', user: string) {
  const base = type === 'github' ? 'https://github.com' : 'https://twitter.com'
  return `${base}/${encodeURIComponent(user)}`
}

function parseItem(entry: string | SponsorEntry): SponsorItem {
  const isStr = typeof entry === 'string'
  const raw: SponsorEntry = isStr ? {} : entry

  let type: SponsorType
  let url = raw.url || ''
  let username = raw.username || ''
  const name = raw.name || ''
  let href = raw.href || ''

  if (isStr) {
    const s = entry.trim()
    url = s
    if (s.startsWith('@')) {
      type = 'twitter'
      username = s.replace(/^@/, '')
    } else if (/^https?:\/\//i.test(s)) {
      const parsed = parseUrl(s)
      type = parsed ? typeFromUrl(parsed) : 'logo'
      if (parsed && type !== 'logo') {
        username = userFromUrl(parsed)
        href = profileUrl(type, username)
      } else {
        href = s
      }
    } else {
      type = 'github'
      username = s
      href = profileUrl('github', username)
    }
  } else {
    if (raw.type) type = raw.type
    else if (username) type = 'github'
    else if (/^https?:\/\//i.test(url)) {
      const parsed = parseUrl(url)
      type = parsed ? typeFromUrl(parsed) : 'logo'
    } else type = 'logo'

    if (!href) {
      href =
        type !== 'logo' && username ? profileUrl(type, username) : url || '#'
    }
  }

  let imgSrc = ''
  let label = name
  let alt = name || 'Logo'

  if (type === 'logo') {
    const explicitLogo = raw.logo || raw.logoUrl || raw.img || raw.image || ''
    if (isImageUrl(explicitLogo)) imgSrc = explicitLogo
    else if (isImageUrl(url)) imgSrc = url
  } else {
    const parsed = url ? parseUrl(url) : undefined
    const user = username || (parsed ? userFromUrl(parsed) : '')
    const platform = type === 'github' ? 'GitHub' : 'Twitter'
    if (type === 'github' && user)
      imgSrc = `https://github.com/${encodeURIComponent(user)}.png`
    label = name || `@${user}`
    alt = `${name || user} (${platform})`
  }

  return {
    type,
    href: href || '#',
    imgSrc,
    label,
    alt,
    logoContain: type === 'logo' && Boolean(raw.logoContain),
  }
}

const sponsors: (string | SponsorEntry)[] = [
  {
    type: 'logo',
    logoUrl: 'https://argentinadatos.com/assets/sponsors/revolt.png',
    url: 'https://revolt.digital/',
    name: 'Revolt',
  },
  {
    type: 'logo',
    logoUrl: 'https://argentinadatos.com/assets/sponsors/theonclub.jpg',
    url: 'https://www.theonclub.com/',
    name: 'O(n) Club',
  },
  'https://github.com/catdevnull',
  'https://github.com/Xyborg',
  {
    type: 'logo',
    logoUrl: 'https://argentinadatos.com/assets/sponsors/diploi.png',
    url: 'https://diploi.com/',
    name: 'Diploi',
  },
  {
    type: 'logo',
    logoUrl: 'https://vzlalegal.com/favicon.png',
    url: 'https://vzlalegal.com/',
    name: 'VZLA Legal',
  },
  {
    type: 'logo',
    logoUrl: 'https://argentinadatos.com/assets/sponsors/firecrawl.svg',
    url: 'https://www.firecrawl.dev/',
    name: 'Firecrawl',
    logoContain: true,
  },
  { type: 'logo', url: '/docs/sponsors', name: 'Tu Logo' },
]

const items = sponsors.map(parseItem)
</script>

<template>
  <div class="flex flex-col gap-w">
    <div
      class="flex flex-wrap gap-2 items-center"
      :style="{ '--size': sizePx }"
    >
      <a
        v-for="(it, idx) in items"
        :key="idx"
        :href="it.href"
        :aria-label="it.label || 'Sponsor'"
        :title="it.label || undefined"
        target="_blank"
        rel="noopener noreferrer"
        class="group inline-flex items-center overflow-hidden rounded-full bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 border border-transparent hover:border-indigo-300 dark:hover:border-indigo-600 !no-underline"
        :style="{ maxWidth: 'var(--size)', height: 'var(--size)' }"
      >
        <div
          class="flex-shrink-0 w-[var(--size)] h-[var(--size)] flex items-center justify-center overflow-hidden"
        >
          <UIcon
            v-if="it.type === 'twitter'"
            mode="svg"
            name="i-mdi-twitter"
            class="text-gray-500 group-hover:text-gray-700 dark:text-gray-300 dark:group-hover:text-white text-xl"
          />
          <img
            v-else-if="it.imgSrc"
            :src="it.imgSrc"
            :alt="it.alt"
            :class="
              it.logoContain
                ? 'max-h-full max-w-full object-contain p-1'
                : 'h-full w-full object-cover'
            "
            loading="lazy"
          />
          <UIcon
            v-else
            mode="svg"
            name="i-mdi-image"
            class="text-gray-400 text-xl"
          />
        </div>
        <div
          class="pl-2 pr-3 whitespace-nowrap text-sm text-gray-700 dark:text-gray-200"
        >
          {{ it.label }}
        </div>
      </a>
    </div>

    <NuxtLink
      to="/docs/sponsors"
      :prefetch="false"
      class="mt-4 text-sm text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300"
      title="Ver todos los sponsors"
      aria-label="Ver todos los sponsors"
    >
      Ver sponsors
    </NuxtLink>
  </div>
</template>

<style scoped>
/* Hover-to-expand behavior using max-width transition. */
a.group {
  transition:
    max-width 220ms ease,
    background-color 150ms ease,
    border-color 150ms ease;
}
a.group:hover,
a.group:focus-visible {
  max-width: 20rem !important; /* allow pill to expand to reveal text */
}
</style>
