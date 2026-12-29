import type { ECharts, EChartsCoreOption } from 'echarts/core'
import type { Ref } from 'vue'

type EchartsModule = typeof import('~/examples/echarts')

let echartsModule: Promise<EchartsModule> | undefined

function loadEcharts(): Promise<EchartsModule> | undefined {
  if (!import.meta.client) return
  echartsModule ??= import('~/examples/echarts').catch(error => {
    echartsModule = undefined
    throw error
  })
  return echartsModule
}

export function useEcharts(chartRef: Ref<HTMLElement | null | undefined>) {
  const { isDark } = useMountedTheme()
  const theme = computed(() => (isDark.value ? 'dark' : 'default'))

  let instance: ECharts | null = null
  let instanceTheme: string | undefined
  let options: EChartsCoreOption | undefined
  let disposed = false
  let resizeTimer: ReturnType<typeof setTimeout> | undefined

  function dispose() {
    instance?.dispose()
    instance = null
  }

  async function render() {
    if (!import.meta.client || disposed || !options) return
    const echarts = await loadEcharts()
    if (!echarts) return
    const { init } = echarts
    const el = chartRef.value
    if (disposed || !el || !options) return

    if (instance && (instanceTheme !== theme.value || instance.getDom() !== el))
      dispose()

    if (!instance) {
      instanceTheme = theme.value
      instance = init(el, instanceTheme, { renderer: 'svg' })
    }

    instance.clear()
    instance.setOption(
      theme.value === 'dark'
        ? { backgroundColor: 'transparent', ...options }
        : options,
    )
  }

  function setOptions(next: EChartsCoreOption) {
    if (!import.meta.client) return Promise.resolve()
    options = normalizeEchartsOptionColors(next)
    return render()
  }

  function onResize() {
    clearTimeout(resizeTimer)
    resizeTimer = setTimeout(() => instance?.resize(), 300)
  }

  watch(theme, () => void render())

  onMounted(() => window.addEventListener('resize', onResize))

  onBeforeUnmount(() => {
    disposed = true
    clearTimeout(resizeTimer)
    window.removeEventListener('resize', onResize)
    dispose()
  })

  return {
    setOptions,
    getInstance: () => instance,
    theme,
  }
}
