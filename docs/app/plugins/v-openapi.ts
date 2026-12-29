import { setDefaultOptions } from 'date-fns'
import { es } from 'date-fns/locale/es'
import { generateCodeSample, useShiki, useTheme, VOpenapi } from 'v-openapi'
import { OPERATIONS_PREFIX } from '#shared/site'

export default defineNuxtPlugin(nuxtApp => {
  setDefaultOptions({ locale: es })

  // useTheme keeps module-level state, so drop a previous 'url' entry between SSR renders.
  const defaultLanguages = useTheme()
    .getCodeSamplesAvailableLanguages()
    .filter(language => language.lang !== 'url')

  // Each page passes its own sliced spec, so no global spec is registered here.
  nuxtApp.vueApp.use(VOpenapi, {
    copyCode: import.meta.client,
    // The layout already wraps pages in `.vp-doc`.
    vpDoc: false,
    config: {
      i18n: {
        locale: 'es',
      },
      theme: {
        // An empty grammar keeps the unhighlighted fallback without a warning.
        shikiLanguages: { plain: [] },
      },
      linksPrefixes: {
        operations: OPERATIONS_PREFIX,
      },
      codeSamples: {
        defaultLang: 'url',
        availableLanguages: [
          {
            lang: 'url',
            label: 'URL',
            highlighter: 'plain',
          },
          ...defaultLanguages,
        ],
        generator: async (langConfig, request) => {
          if (langConfig.lang === 'url') {
            return request.url.href
          }

          if (langConfig.lang === 'curl') {
            return `curl -L '${request.url}'`
          }

          return generateCodeSample(langConfig, request)
        },
      },
    },
  })

  if (import.meta.client) {
    useShiki().init()
  }
})
