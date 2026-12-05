import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const openapi = JSON.parse(
  readFileSync(join(process.cwd(), 'docs/public/openapi.json'), 'utf8'),
)

describe('openapi enrichment', () => {
  it('documenta ProblemDetails tipado', () => {
    const problem = openapi.components?.schemas?.ProblemDetails
    expect(problem).toBeTruthy()
    expect(problem.properties.code).toBeTruthy()
    expect(problem.properties.title).toBeTruthy()
  })

  it('operaciones tienen errores tipados y schema 200 inline', () => {
    let ops = 0
    let withErrors = 0
    let inline200 = 0
    for (const methods of Object.values(openapi.paths || {})) {
      for (const [method, op] of Object.entries(methods)) {
        if (!['get', 'post', 'put', 'patch', 'delete'].includes(method))
          continue
        if (!op?.operationId)
          continue
        ops++
        if (op.responses?.['404']?.content?.['application/problem+json'])
          withErrors++
        const schema = op.responses?.['200']?.content?.['application/json']?.schema
        if (schema && !schema.$ref)
          inline200++
      }
    }
    expect(ops).toBeGreaterThan(0)
    expect(withErrors).toBe(ops)
    expect(inline200).toBe(ops)
  })
})
