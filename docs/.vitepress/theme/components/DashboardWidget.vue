<script setup lang="ts">
import { useData } from 'vitepress'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'

const AUTO_MIN_HEIGHT = 320
const RESIZE_MESSAGE = 'argentinadatos:embed-resize'
const DASHBOARD_URL = 'https://dashboard.argentinadatos.com'

const props = defineProps<{
  /** Dashboard page path, e.g. `/economia/tipo-de-cambio`. */
  path: string
  /** Panel key on that page (explicit `panelKey` or slug of the panel title). */
  panel: string
  /** Fixed iframe content height in px. Omit to size the frame to the embed content. */
  height?: number
  /** Accessible title for the iframe. */
  title: string
}>()

const { isDark } = useData()

const isAuto = computed(() => props.height == null)
const autoHeight = ref(AUTO_MIN_HEIGHT)
const iframeRef = ref<HTMLIFrameElement | null>(null)

const frameHeight = computed(() =>
  isAuto.value ? autoHeight.value : (props.height as number),
)

// Render the iframe only on the client so its theme matches the current
// VitePress appearance (isDark is unknown during SSR).
const mounted = ref(false)

const src = computed(() => {
  const params = new URLSearchParams({
    path: props.path,
    panel: props.panel,
    theme: isDark.value ? 'dark' : 'light',
  })
  return `${DASHBOARD_URL}/embed?${params.toString()}`
})

const pageUrl = computed(() => `${DASHBOARD_URL}${props.path}`)

watch(src, () => {
  if (isAuto.value) autoHeight.value = AUTO_MIN_HEIGHT
})

function onMessage(event: MessageEvent) {
  if (!isAuto.value) return
  if (event.origin !== DASHBOARD_URL) return
  const iframe = iframeRef.value
  if (!iframe || event.source !== iframe.contentWindow) return
  const data = event.data
  if (!data || typeof data !== 'object' || data.type !== RESIZE_MESSAGE) return
  const next = Number(data.height)
  if (!Number.isFinite(next) || next < 1) return
  autoHeight.value = Math.ceil(next)
}

onMounted(() => {
  mounted.value = true
  window.addEventListener('message', onMessage)
})

onUnmounted(() => {
  window.removeEventListener('message', onMessage)
})
</script>

<template>
  <figure class="dashboard-widget">
    <div class="dashboard-widget__frame" :style="{ height: `${frameHeight + 2}px` }">
      <iframe
        v-if="mounted"
        :key="src"
        ref="iframeRef"
        :src="src"
        :title="title"
        :scrolling="isAuto ? 'no' : undefined"
        loading="lazy"
        referrerpolicy="strict-origin-when-cross-origin"
      />
    </div>
    <figcaption class="dashboard-widget__caption">
      <a :href="pageUrl" target="_blank" rel="noopener noreferrer">
        Ver en el dashboard <span aria-hidden="true">&#x2197;&#xFE0E;</span>
      </a>
    </figcaption>
  </figure>
</template>

<style scoped>
.dashboard-widget {
  margin: 16px 0 24px;
}

.dashboard-widget__frame {
  width: 100%;
  overflow: hidden;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background-color: var(--vp-c-bg-soft);
}

.dashboard-widget__frame iframe {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
}

.dashboard-widget__caption {
  margin-top: 6px;
  text-align: right;
  font-size: 13px;
}

.dashboard-widget__caption a {
  color: var(--vp-c-text-2);
  text-decoration: none;
}

.dashboard-widget__caption a:hover {
  color: var(--vp-c-brand-1);
  text-decoration: underline;
}
</style>
