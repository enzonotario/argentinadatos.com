import { join } from 'node:path'
import {
  addTemplate,
  addTypeTemplate,
  defineNuxtModule,
  useLogger,
} from 'nuxt/kit'
import { emptyCafecitos, fetchLatestCafecitos } from './fetch'

export default defineNuxtModule({
  meta: { name: 'argentinadatos-cafecitos' },
  async setup(_options, nuxt) {
    const logger = useLogger('cafecitos')
    // Cafecito data is captured once at build time and shipped as a static module.
    const data = nuxt.options._prepare
      ? emptyCafecitos()
      : await fetchLatestCafecitos(error =>
          logger.warn(`Could not load Cafecito data: ${String(error)}`),
        )

    addTemplate({
      filename: 'docs-cafecitos.mjs',
      write: true,
      getContents: () => `export const cafecitos = ${JSON.stringify(data)}`,
    })

    addTypeTemplate({
      filename: 'types/docs-cafecitos.d.ts',
      getContents: () => `
declare module '#build/docs-cafecitos.mjs' {
  import type { LatestCafecitosData } from '${join(nuxt.options.rootDir, 'shared/cafecitos')}'
  export const cafecitos: LatestCafecitosData
}
`,
    })
  },
})
