import type { Component } from 'vue'
import { defineAsyncComponent } from 'vue'
import { listExampleOperationIds } from '#shared/operationExamples'

const OperationExamples = defineAsyncComponent(
  () => import('./OperationExamples.vue'),
)

/** Maps an operationId to the async component rendered in that operation's #footer slot. */
export const operationExamples: Record<string, Component> = Object.fromEntries(
  listExampleOperationIds().map(id => [id, OperationExamples]),
)

export function getOperationExample(
  operationId: string,
): Component | undefined {
  return Object.hasOwn(operationExamples, operationId)
    ? operationExamples[operationId]
    : undefined
}
