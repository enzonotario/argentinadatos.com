import { SITE_DESCRIPTION, SITE_NAME } from './shared/site'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  telemetry: false,

  modules: ['@nuxt/ui', '@nuxtjs/mdc'],

  ui: {
    colorMode: false,
    fonts: false,
    prose: false,
    experimental: { componentDetection: true },
  },

  mdc: {
    highlight: false,
    components: { prose: false },
  },

  icon: {
    provider: { server: 'server', client: 'none' },
    serverBundle: { collections: ['lucide', 'mdi'] },
    fallbackToApi: false,
    clientBundle: {
      scan: {
        globInclude: ['app/**/*.{vue,ts}', 'shared/**/*.ts'],
      },
    },
  },

  components: [{ path: '~/components', pathPrefix: false }],

  // The unlayered VitePress build of these styles reproduces the cascade of the previous site.
  css: [
    '~/assets/css/vitepress/index.css',
    'vitepress-openapi/dist/style.css',
    '~/assets/css/main.css',
  ],

  build: {
    transpile: ['v-openapi'],
  },

  hooks: {
    // v-openapi ships hundreds of lazy Shiki grammars that should not be prefetched.
    'build:manifest': manifest => {
      for (const chunk of Object.values(manifest)) chunk.prefetch = false
    },
  },

  experimental: {
    // Pages load their data from prerendered JSON under /_docs.
    payloadExtraction: false,
    prerenderErrorPages: true,
  },

  nitro: {
    preset: 'static',
    prerender: {
      autoSubfolderIndex: false,
      crawlLinks: false,
      failOnError: true,
    },
  },

  vite: {
    server: {
      watch: { ignored: ['**/.vitepress/**', '**/docs/docs/**'] },
    },
  },

  runtimeConfig: {
    docsRootDir: '',
    public: {
      gtagId: '',
    },
  },

  $production: {
    runtimeConfig: {
      public: {
        gtagId: process.env.VITE_GTAG || '',
      },
    },
  },

  app: {
    head: {
      htmlAttrs: { lang: 'es-AR' },
      title: SITE_NAME,
      titleTemplate: `%s | ${SITE_NAME}`,
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: SITE_DESCRIPTION },
      ],
      link: [{ rel: 'icon', href: '/favicon.ico' }],
      script: [
        {
          key: 'theme-init',
          innerHTML: `(() => {
            try {
              const saved = localStorage.getItem('vitepress-theme-appearance');
              const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
              document.documentElement.classList.toggle('dark', saved === 'dark' || ((!saved || saved === 'auto') && prefersDark));
            } catch {}
          })();`,
        },
      ],
    },
  },
})
