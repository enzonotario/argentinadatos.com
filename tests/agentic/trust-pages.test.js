import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

function plainLength(mdPath) {
  const raw = readFileSync(join(process.cwd(), mdPath), 'utf8')
  const body = raw.replace(/^---[\s\S]*?---\n/, '')
  return body.replace(/[#>*`\[\]()]/g, '').replace(/\s+/g, ' ').trim().length
}

describe('trust anchor pages', () => {
  it('about/contact/privacy tienen >= 500 caracteres', () => {
    expect(plainLength('docs/docs/about.md')).toBeGreaterThanOrEqual(500)
    expect(plainLength('docs/docs/contact.md')).toBeGreaterThanOrEqual(500)
    expect(plainLength('docs/docs/privacidad.md')).toBeGreaterThanOrEqual(500)
  })

  it('llms guide incluye when-to-use', () => {
    const guide = readFileSync(join(process.cwd(), 'docs/.vitepress/llmGuide.js'), 'utf8')
    expect(guide).toContain('When to use this')
    expect(guide).toContain('npx argentinadatos')
  })

  it('homepage declara canonical + JSON-LD', () => {
    const index = readFileSync(join(process.cwd(), 'docs/index.md'), 'utf8')
    expect(index).toContain("rel: 'canonical'")
    expect(index).toContain('https://argentinadatos.com/')
    expect(index).toContain('application/ld+json')
    expect(index).toContain('SoftwareApplication')
    expect(index).toContain('Organization')
    expect(index).toContain('contactPoint')
    expect(index).toContain('"@type":"Dataset"')
    expect(index).toContain('"license":"https://argentinadatos.com/docs/uso.html"')
    expect(index).toContain('"creator":{"@type":"Organization","name":"ArgentinaDatos"')
  })
})
