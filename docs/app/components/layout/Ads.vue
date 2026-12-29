<script setup lang="ts">
const BASE_URL = 'https://api.argentinadatos.com/static/assets/arq/'
const LINK_URL =
  'https://www.arqfinance.com/referrals/arr?referralCode=enzonotario_sJx&pid=referral&c=arr&is_retargeting=true'

const banner = {
  id: 1,
  desktopUrl: `${BASE_URL}desktop.gif`,
  mobileUrl: `${BASE_URL}mobile.gif`,
  altText: 'ARQ — Pagá tus compras online en dólares',
  linkUrl: LINK_URL,
}

const isMobile = ref(false)
const imageError = ref(false)
const image = useTemplateRef<HTMLImageElement>('image')
let disposed = false

const currentBanner = computed(() => (imageError.value ? null : banner))

const bannerImageUrl = computed(() => {
  if (!currentBanner.value) return ''
  return isMobile.value
    ? currentBanner.value.mobileUrl
    : currentBanner.value.desktopUrl
})

function checkMobile() {
  isMobile.value = window.innerWidth < 768
}

function handleImageError() {
  imageError.value = true
}

onMounted(() => {
  // An image that failed before hydration never fires the error handler.
  if (image.value?.complete && image.value.naturalWidth === 0)
    handleImageError()

  const start = () => {
    if (disposed) return
    checkMobile()
    window.addEventListener('resize', checkMobile, { passive: true })
  }
  if (window.requestIdleCallback) window.requestIdleCallback(start)
  else setTimeout(start, 1)
})

onBeforeUnmount(() => {
  disposed = true
  window.removeEventListener('resize', checkMobile)
})
</script>

<template>
  <div v-if="currentBanner" class="relative">
    <a
      :href="currentBanner.linkUrl"
      target="_blank"
      rel="noopener noreferrer"
      class="block w-full"
    >
      <img
        ref="image"
        :src="bannerImageUrl"
        :alt="currentBanner.altText"
        class="w-full rounded-lg"
        loading="lazy"
        decoding="async"
        @error="handleImageError"
      />
    </a>
  </div>
</template>
