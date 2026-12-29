/**
 * Dark mode as applied to the document. `useColorTheme` only syncs after the
 * whole app mounts, so client-only consumers read the root class directly.
 * Only use this value in markup that is rendered on the client.
 */
export function useMountedTheme() {
  const { isDark: appDark } = useColorTheme()
  const isDark = ref(
    import.meta.client && document.documentElement.classList.contains('dark'),
  )

  watch(appDark, value => (isDark.value = value), { flush: 'sync' })

  return { isDark }
}
