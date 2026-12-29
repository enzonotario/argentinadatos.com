<script setup lang="ts">
import type { Component } from 'vue'
import { OAMarkdown } from 'v-openapi'
import type { ExampleChartName } from '#shared/operationExamples'
import { getExampleBlocks } from '#shared/operationExamples'

defineOptions({ inheritAttrs: false })

const props = defineProps<{ operationId: string }>()

const blocks = computed(() => getExampleBlocks(props.operationId))

const chartLoaders = import.meta.glob<{ default: Component }>(
  '../components/charts/Chart*.vue',
)

const charts = new Map<ExampleChartName, Component>()

function chartComponent(name: ExampleChartName): Component {
  let component = charts.get(name)
  if (!component) {
    const loader = chartLoaders[`../components/charts/${name}.vue`]
    if (!loader) throw new Error(`Missing chart component ${name}`)
    component = defineAsyncComponent(loader)
    charts.set(name, component)
  }
  return component
}
</script>

<template>
  <DocsHeading as="h2" id="ejemplos-de-uso" title="Ejemplos de uso" />
  <template v-for="(block, index) in blocks" :key="index">
    <DashboardWidget v-if="block.kind === 'widget'" v-bind="block.widget" />
    <ClientOnly v-else-if="block.kind === 'chart'">
      <component :is="chartComponent(block.chart)" />
    </ClientOnly>
    <OAMarkdown v-else :content="block.markdown" />
  </template>
</template>
