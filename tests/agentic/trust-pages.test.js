import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { homeSeo } from '../../docs/shared/homeSeo.ts'
import {
  buildRedirects,
  injectLlmGuide,
} from '../../docs/shared/static/artifacts.ts'
import { LLM_AGENTS_DETAILS } from '../../docs/shared/static/llmGuide.ts'

const read = path => readFileSync(join(process.cwd(), path), 'utf8')

function plainLength(mdPath) {
  const raw = read(mdPath)
  const body = raw.replace(/^---[\s\S]*?---\n/, '')
  return body
    .replace(/[#>*`\[\]()]/g, '')
    .replace(/\s+/g, ' ')
    .trim().length
}

describe('trust anchor pages', () => {
  it('about/contact/privacy tienen >= 500 caracteres', () => {
    expect(plainLength('docs/content/about.md')).toBeGreaterThanOrEqual(500)
    expect(plainLength('docs/content/contact.md')).toBeGreaterThanOrEqual(500)
    expect(plainLength('docs/content/privacidad.md')).toBeGreaterThanOrEqual(
      500,
    )
  })

  it('about/contact/privacy se sirven desde las rutas de confianza', () => {
    const slugs = ['about', 'contact', 'privacidad', 'deprecation']
    const redirects = buildRedirects([
      ...slugs.map(slug => `/docs/${slug}`),
      '/docs/operations/get-finanzas-creditos-hipotecarios-uva',
    ]).split('\n')
    expect(redirects).toContain('/about /docs/about 200')
    expect(redirects).toContain('/contact /docs/contact 200')
    expect(redirects).toContain('/privacy /docs/privacidad 200')
    for (const slug of slugs)
      expect(read(`docs/content/${slug}.md`)).toBeTruthy()
  })

  it('llms guide incluye when-to-use', () => {
    const guide = read('docs/shared/static/llmGuide.ts')
    expect(guide).toContain('When to use this')
    expect(guide).toContain('npx argentinadatos')

    const injected = injectLlmGuide('# ArgentinaDatos API\n')
    expect(injected).toContain('## When to use this')
    expect(injected).toContain(LLM_AGENTS_DETAILS.trim())
    expect(injectLlmGuide(injected)).toBe(injected)
    expect(read('docs/modules/static-artifacts/write.ts')).toContain(
      'injectLlmGuide(llms)',
    )
  })

  it('homepage declara canonical + JSON-LD', () => {
    const index = read('docs/app/pages/index.vue')
    expect(index).toContain("rel: 'canonical', href: homeSeo.canonical")
    expect(index).toContain("type: 'application/ld+json'")
    expect(index).toContain('homeSeo.jsonLd.map')
    expect(index).toContain('innerHTML: JSON.stringify(block)')

    expect(homeSeo.canonical).toBe('https://argentinadatos.com/')
    const jsonLd = homeSeo.jsonLd.map(block => JSON.stringify(block)).join('\n')
    expect(jsonLd).toContain('SoftwareApplication')
    expect(jsonLd).toContain('Organization')
    expect(jsonLd).toContain('contactPoint')
    expect(jsonLd).toContain('"@type":"Dataset"')
    expect(jsonLd).toContain(
      '"license":"https://argentinadatos.com/docs/uso.html"',
    )
    expect(jsonLd).toContain(
      '"creator":{"@type":"Organization","name":"ArgentinaDatos"',
    )

    const byType = Object.fromEntries(
      homeSeo.jsonLd.map(block => [block['@type'], block]),
    )
    expect(byType.Organization.contactPoint.email).toBeTruthy()
    expect(byType.Dataset.license).toBe(
      'https://argentinadatos.com/docs/uso.html',
    )
    expect(byType.Dataset.creator.name).toBe('ArgentinaDatos')
    expect(byType.SoftwareApplication.name).toBe('ArgentinaDatos')
  })
})
