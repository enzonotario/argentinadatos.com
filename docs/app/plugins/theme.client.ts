import { useTheme } from 'v-openapi'

export default defineNuxtPlugin(nuxtApp => {
  const { isDark } = useColorTheme()
  const vpDark = useTheme().isDark

  // Sync after hydration so the server-rendered markup matches the first client render.
  nuxtApp.hook('app:mounted', () => {
    watch(vpDark, value => (isDark.value = value), { immediate: true })
  })
})
