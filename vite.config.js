import { URL, fileURLToPath } from 'node:url'
import { defineConfig, transformWithEsbuild } from 'vite'

const docsShared = fileURLToPath(new URL('./docs/shared/', import.meta.url))

// docs/tsconfig.json points at generated Nuxt files that a plain install lacks.
const docsSharedTs = {
  name: 'docs-shared-ts',
  enforce: 'pre',
  async transform(code, id) {
    if (!id.startsWith(docsShared) || !id.endsWith('.ts')) return
    const result = await transformWithEsbuild(code, id, {
      loader: 'ts',
      tsconfigRaw: '{}',
    })
    return { code: result.code, map: result.map }
  },
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [docsSharedTs],
  esbuild: {
    exclude: [/\.js$/, /\/docs\/shared\/.*\.ts$/],
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
    extensions: ['.js', '.json', '.jsx', '.mjs', '.ts', '.tsx'],
  },
  build: {
    rollupOptions: {
      input: {
        index: './src/index.js',
      },
    },
  },
  test: {
    testTimeout: 15_000,
    include: ['tests/**/*.test.js', 'tests/**/*.spec.js'],
    setupFiles: ['./scripts/vitest.setup.mjs'],
  },
})
