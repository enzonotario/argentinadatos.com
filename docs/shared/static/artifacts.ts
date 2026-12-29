import { documentedOperations } from '../documentedOperations'
import type { OpenApiPathItem, OpenApiSpec } from '../openapi/sliceSpec'
import { HTTP_METHODS } from '../openapi/sliceSpec'
import { operationRoute, SITE_URL } from '../site'
import { LLM_AGENTS_DETAILS } from './llmGuide'

/** Copy of the spec that only keeps the allowlisted operations. */
export function filterDocumentedSpec(
  spec: OpenApiSpec,
  allowlist: readonly string[] = documentedOperations,
): OpenApiSpec {
  const allowed = new Set(allowlist.map(id => id.normalize('NFC')))
  const copy = structuredClone(spec)
  const paths: Record<string, OpenApiPathItem> = {}

  for (const [path, pathItem] of Object.entries(copy.paths ?? {})) {
    if (!pathItem) continue
    let kept = 0
    for (const method of HTTP_METHODS) {
      const operation = pathItem[method]
      if (!operation) continue
      const id = operation.operationId as string | undefined
      if (id && allowed.has(id.normalize('NFC'))) kept++
      else delete pathItem[method]
    }
    if (kept > 0) paths[path] = pathItem
  }

  copy.paths = paths
  return copy
}

export const LLMS_OPERATION_ROUTE = 'docs/operations/{operationId}'
export const LLMS_INTRODUCTION_ROUTE = 'docs/index'

export function injectLlmGuide(llms: string): string {
  if (llms.includes('## When to use this')) return llms
  return `${llms.trim()}\n\n${LLM_AGENTS_DETAILS.trim()}\n`
}

/** Canonical URL of a page route, as rendered by `useDocsSeo`. */
export function canonicalUrl(route: string): string {
  const path = route === '/docs' ? '/docs/' : route
  return `${SITE_URL}${encodeURI(path)}`
}

export function buildSitemap(routes: readonly string[]): string {
  const urls = [...new Set(routes.map(canonicalUrl))]
  const entries = urls.map(url => `<url><loc>${url}</loc></url>`).join('')
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries}</urlset>`
}

export const trustRewrites: readonly [string, string][] = [
  ['/about', '/docs/about'],
  ['/contact', '/docs/contact'],
  ['/privacy', '/docs/privacidad'],
  ['/deprecation', '/docs/deprecation'],
]

export const movedOperations: readonly [string, string][] = [
  ['get-finanzas-hipotecarios-uva', 'get-finanzas-creditos-hipotecarios-uva'],
]

/** Cloudflare Pages `_redirects`. Suffix-less targets keep 200 rewrites in place. */
export function buildRedirects(routes: readonly string[]): string {
  const pages = new Set(routes)
  const lines: string[] = []

  for (const [from, to] of trustRewrites) {
    if (!pages.has(to)) throw new Error(`Missing rewrite target ${to}`)
    lines.push(`${from} ${to} 200`, `${from}/ ${to} 200`)
  }

  for (const [oldId, newId] of movedOperations) {
    const from = operationRoute(oldId)
    const to = operationRoute(newId)
    if (pages.has(from)) throw new Error(`Redirect source ${from} is a page`)
    if (!pages.has(to)) throw new Error(`Missing redirect target ${to}`)
    lines.push(`${from} ${to} 301`, `${from}.html ${to} 301`)
  }

  return `${lines.join('\n')}\n`
}

const corsPaths = [
  '/openapi.json',
  '/context7.json',
  '/docs/context7.json',
  '/llms.txt',
]

export function buildHeaders(): string {
  const rules: [string, string[]][] = [
    ['/*', ['X-Content-Type-Options: nosniff']],
    ...corsPaths.map(
      path => [path, ['Access-Control-Allow-Origin: *']] as [string, string[]],
    ),
    ['/_nuxt/*', ['Cache-Control: public, max-age=31536000, immutable']],
    // The build manifest pointer is not hashed and must be revalidated.
    [
      '/_nuxt/builds/latest.json',
      ['! Cache-Control', 'Cache-Control: public, max-age=0, must-revalidate'],
    ],
  ]
  return rules
    .map(([path, headers]) =>
      [path, ...headers.map(header => `  ${header}`), ''].join('\n'),
    )
    .join('\n')
}
