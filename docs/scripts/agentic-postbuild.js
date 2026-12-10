/**
 * Post VitePress build: agent artifacts into outDir (CF Pages asset root).
 */
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { LLM_AGENTS_DETAILS } from '../.vitepress/llmGuide.js'
import { buildHtmlError, buildMarkdownError } from '../../lib/agentic/errors.js'

const docsRoot = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(docsRoot, '.vitepress/dist')
const repoRoot = join(docsRoot, '..')

function injectLlms(filePath) {
  if (!existsSync(filePath))
    return
  const current = readFileSync(filePath, 'utf8')
  if (current.includes('## When to use this'))
    return
  writeFileSync(filePath, `${current.trim()}\n\n${LLM_AGENTS_DETAILS.trim()}\n`)
}

function writeRedirects() {
  writeFileSync(
    join(outDir, '_redirects'),
    [
      '/about /docs/about.html 200',
      '/about/ /docs/about.html 200',
      '/contact /docs/contact.html 200',
      '/contact/ /docs/contact.html 200',
      '/privacy /docs/privacidad.html 200',
      '/privacy/ /docs/privacidad.html 200',
      '/deprecation /docs/deprecation.html 200',
      '/deprecation/ /docs/deprecation.html 200',
      '',
    ].join('\n'),
  )
}

function writeHeaders() {
  writeFileSync(
    join(outDir, '_headers'),
    [
      '/*',
      '  X-Content-Type-Options: nosniff',
      '',
      '/openapi.json',
      '  Access-Control-Allow-Origin: *',
      '',
      '/context7.json',
      '  Access-Control-Allow-Origin: *',
      '',
      '/docs/context7.json',
      '  Access-Control-Allow-Origin: *',
      '',
      '/llms.txt',
      '  Access-Control-Allow-Origin: *',
      '',
    ].join('\n'),
  )
}

function copyRoutes() {
  const src = join(repoRoot, 'public-routes.json')
  if (existsSync(src))
    copyFileSync(src, join(outDir, '_routes.json'))
}

if (!existsSync(outDir)) {
  console.error('agentic-postbuild: missing outDir', outDir)
  process.exit(1)
}

injectLlms(join(outDir, 'llms.txt'))
writeFileSync(join(outDir, '404.md'), buildMarkdownError('/'))
writeFileSync(join(outDir, '404.html'), buildHtmlError('/'))
writeRedirects()
writeHeaders()
copyRoutes()

console.log('agentic-postbuild: ok')
