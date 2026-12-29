import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  addTemplate,
  addTypeTemplate,
  defineNuxtModule,
  useLogger,
} from 'nuxt/kit'
import { documentedOperations } from '../shared/documentedOperations'
import { buildNavigation, flattenNavigation } from '../shared/navigation'
import { findUndocumentedExamples } from '../shared/operationExamples'
import type { OpenApiSpec } from '../shared/openapi/sliceSpec'
import { listOperations } from '../shared/openapi/sliceSpec'
import { parseFrontmatterLayout, staticPageLayouts } from '../shared/pageLayout'
import {
  contentDataUrl,
  INTRO_DATA_URL,
  operationDataUrl,
  operationRoute,
  SEARCH_DATA_URL,
} from '../shared/site'
import { writeStaticArtifacts } from './static-artifacts/write'

export default defineNuxtModule({
  meta: { name: 'argentinadatos-docs' },
  setup(_options, nuxt) {
    const logger = useLogger('docs')
    const rootDir = nuxt.options.rootDir
    const specPath = join(rootDir, 'public', 'openapi.json')
    const contentDir = join(rootDir, 'content')

    const spec = JSON.parse(readFileSync(specPath, 'utf8')) as OpenApiSpec
    const specIds = listOperations(spec).map(entry => entry.operationId)
    if (new Set(specIds).size !== specIds.length) {
      throw new Error('Duplicate operationId found in public/openapi.json')
    }

    const contentSlugs = readdirSync(contentDir)
      .filter(file => file.endsWith('.md'))
      .map(file => file.slice(0, -3))
      .sort()

    const pageLayouts = {
      ...Object.fromEntries(
        contentSlugs.map(slug => [
          `/docs/${slug}`,
          parseFrontmatterLayout(
            readFileSync(join(contentDir, `${slug}.md`), 'utf8'),
          ),
        ]),
      ),
      ...staticPageLayouts,
    }

    const { navigation, unmatched, missing, unknown, undocumented } =
      buildNavigation(spec)
    if (unknown.length > 0) {
      throw new Error(
        `shared/documentedOperations.ts lists operationId(s) missing from public/openapi.json: ${unknown.join(', ')}`,
      )
    }
    if (unmatched.length > 0) {
      throw new Error(
        `Documented operation(s) match no sidebar group in shared/navigation.ts: ${unmatched.join(', ')}`,
      )
    }
    if (missing.length > 0) {
      logger.warn(
        `shared/navigation.ts references undocumented operationId(s): ${missing.join(', ')}`,
      )
    }
    if (undocumented.length > 0) {
      logger.info(
        `Skipping ${undocumented.length} undocumented operation(s): ${undocumented.join(', ')}`,
      )
    }

    const strayExamples = findUndocumentedExamples(documentedOperations)
    if (strayExamples.length > 0) {
      throw new Error(
        `shared/operationExamples.ts lists undocumented operationId(s): ${strayExamples.join(', ')}`,
      )
    }

    const operationIds = flattenNavigation(navigation.groups).map(
      page => page.operationId!,
    )

    addTemplate({
      filename: 'docs-navigation.mjs',
      write: true,
      getContents: () =>
        [
          `export const navigation = ${JSON.stringify(navigation)}`,
          `export const contentSlugs = ${JSON.stringify(contentSlugs)}`,
          `export const pageLayouts = ${JSON.stringify(pageLayouts)}`,
        ].join('\n'),
    })

    addTypeTemplate({
      filename: 'types/docs-navigation.d.ts',
      getContents: () => `
declare module '#build/docs-navigation.mjs' {
  import type { DocsNavigation } from '${join(rootDir, 'shared/navigation')}'
  export const navigation: DocsNavigation
  export const contentSlugs: string[]
  import type { PageLayoutOptions } from '${join(rootDir, 'shared/pageLayout')}'
  export const pageLayouts: Record<string, PageLayoutOptions>
}
`,
    })

    nuxt.options.runtimeConfig.docsRootDir = rootDir

    const pageRoutes = [
      '/',
      '/docs',
      '/docs/sponsors',
      ...contentSlugs.map(slug => `/docs/${slug}`),
      ...operationIds.map(operationRoute),
    ]
    const dataRoutes = [
      INTRO_DATA_URL,
      SEARCH_DATA_URL,
      ...contentSlugs.map(contentDataUrl),
      ...operationIds.map(operationDataUrl),
    ]

    nuxt.hook('nitro:config', config => {
      config.prerender ||= {}
      config.prerender.routes = [
        ...(config.prerender.routes ?? []),
        ...pageRoutes,
        ...dataRoutes,
      ]
    })

    nuxt.hook('nitro:init', nitro => {
      nitro.hooks.hook('prerender:generate', route => {
        // The docs index is served at /docs/ like the previous site.
        if (route.route === '/docs') route.fileName = '/docs/index.html'
        if (route.route === '/docs/') route.skip = true
      })
    })

    nuxt.hook('nitro:build:public-assets', async nitro => {
      if (!nitro.options.static) return
      await writeStaticArtifacts({
        rootDir,
        outDir: nitro.options.output.publicDir,
        spec,
        routes: pageRoutes,
        operationIds,
      })
      logger.success('Wrote llms, sitemap and hosting artifacts')
    })
  },
})
