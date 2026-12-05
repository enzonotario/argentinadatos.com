import { describe, expect, it } from 'vitest'
import {
  buildHomeMarkdown,
  buildJsonError,
  buildMarkdownError,
} from '../../lib/agentic/errors.js'

describe('agentic errors', () => {
  it('buildJsonError tiene code/title/detail/hint', () => {
    const err = buildJsonError('/v1/nope')
    expect(err.status).toBe(404)
    expect(err.code).toBe('not_found')
    expect(err.title).toBeTruthy()
    expect(err.detail.length).toBeGreaterThan(20)
    expect(err.hint).toContain('openapi.json')
  })

  it('buildMarkdownError es Markdown usable', () => {
    const md = buildMarkdownError('/missing')
    expect(md).toContain('# 404')
    expect(md).toContain('llms.txt')
    expect(md.length).toBeGreaterThan(20)
  })

  it('buildHomeMarkdown incluye when-to-use', () => {
    const md = buildHomeMarkdown()
    expect(md).toContain('## When to use this')
    expect(md).toContain('npx argentinadatos')
  })
})
