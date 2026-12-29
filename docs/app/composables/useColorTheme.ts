import { useTheme } from 'v-openapi'

export function useColorTheme() {
  const isDark = useState('color-theme-dark', () => false)

  function setDark(value: boolean) {
    isDark.value = value
    if (import.meta.client) {
      useTheme().isDark.value = value
      document.documentElement.classList.toggle('dark', value)
      try {
        localStorage.setItem(
          'vitepress-theme-appearance',
          value ? 'dark' : 'light',
        )
      } catch {}
    }
  }

  function toggle() {
    setDark(!isDark.value)
  }

  return { isDark, setDark, toggle }
}
