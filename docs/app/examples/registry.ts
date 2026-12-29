import type { Component } from 'vue'

/** Maps an operationId to the async component rendered in that operation's #footer slot. */
export const operationExamples: Record<string, Component> = {}

export function getOperationExample(
  operationId: string,
): Component | undefined {
  return Object.hasOwn(operationExamples, operationId)
    ? operationExamples[operationId]
    : undefined
}
