import { copyFile, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { generateLlmsFiles } from 'vitepress-openapi'
import {
  buildHtmlError,
  buildMarkdownError,
} from '../../../lib/agentic/errors.js'
import type { OpenApiSpec } from '../../shared/openapi/sliceSpec'
import { operationRoute } from '../../shared/site'
import {
  buildHeaders,
  buildRedirects,
  buildSitemap,
  filterDocumentedSpec,
  injectLlmGuide,
  LLMS_INTRODUCTION_ROUTE,
  LLMS_OPERATION_ROUTE,
} from '../../shared/static/artifacts'

export async function writeStaticArtifacts(options: {
  rootDir: string
  outDir: string
  spec: OpenApiSpec
  routes: readonly string[]
  operationIds: readonly string[]
}): Promise<void> {
  const { rootDir, outDir, spec, routes, operationIds } = options
  const write = (file: string, content: string) =>
    writeFile(join(outDir, file), content)

  await generateLlmsFiles(
    {
      outDir,
      pages: [
        LLMS_INTRODUCTION_ROUTE,
        ...operationIds.map(id => operationRoute(id).slice(1)),
      ],
      site: { base: '/' },
    },
    {
      spec: filterDocumentedSpec(spec),
      operationRoute: LLMS_OPERATION_ROUTE,
      introductionRoute: LLMS_INTRODUCTION_ROUTE,
      openapiUrl: '/openapi.json',
    },
  )

  const llms = await readFile(join(outDir, 'llms.txt'), 'utf8')
  await write('llms.txt', injectLlmGuide(llms))

  await write('sitemap.xml', buildSitemap(routes))
  await write('_redirects', buildRedirects(routes))
  await write('_headers', buildHeaders())
  await copyFile(
    join(rootDir, '..', 'public-routes.json'),
    join(outDir, '_routes.json'),
  )

  // Agents rely on these static error bodies and their links.
  await write('404.md', buildMarkdownError('/'))
  await write('404.html', buildHtmlError('/'))
}
