import { useTheme } from 'v-openapi'

export default defineNuxtPlugin(() => {
  const { isDark } = useColorTheme()
  const vpDark = useTheme().isDark

  // Sync after hydration so the server-rendered markup matches the first client render.
  onNuxtReady(() => {
    watch(vpDark, value => (isDark.value = value), { immediate: true })
  })
})
