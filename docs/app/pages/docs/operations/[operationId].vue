<script setup lang="ts">
import { OAMarkdown, OAOperation } from 'v-openapi'
import type { OpenApiSpec } from '#shared/openapi/sliceSpec'
import { listOperations } from '#shared/openapi/sliceSpec'
import { decodePath, operationDataUrl, operationRoute } from '#shared/site'
import { getOperationExample } from '~/examples/registry'

const route = useRoute()
const operationId = decodePath(String(route.params.operationId ?? ''))

if (!hasOperation(operationId)) throw notFoundError()

const slice = await useDocsData<OpenApiSpec>(operationDataUrl(operationId))
const entry = listOperations(slice)[0]
if (!entry) throw notFoundError()

const { operation } = entry
// v-openapi mutates the document while parsing it.
const spec = structuredClone(toRaw(slice))
const example = getOperationExample(operationId)

useDocsSeo({
  title: operation.summary || operationId,
  description: operation.description || operation.summary,
  path: operationRoute(operationId),
})
</script>

<template>
  <OAOperation :key="operationId" :spec="spec" :operation-id="operationId">
    <template #description>
      <OAMarkdown
        v-if="operation.description"
        :content="operation.description"
      />
      <DataSources :sources="operation['x-data-source']" />
    </template>

    <template v-if="example" #footer="footer">
      <component :is="example" v-bind="footer" />
    </template>
  </OAOperation>
</template>
