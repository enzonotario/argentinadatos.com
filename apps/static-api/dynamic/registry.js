import { loadCaucionesArs, loadCaucionesUsd } from './loaders/cauciones.js'
import { loadRiesgoPaisActual } from './loaders/riesgoPais.js'

const DEFAULT_TTL_MS = 15 * 60 * 1000
const DEFAULT_RIESGO_PAIS_TTL_MS = 60 * 1000

function resolveTtlMs() {
  const raw = Number(process.env.DYNAMIC_CACHE_TTL_MS)
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_TTL_MS
}

function resolveRiesgoPaisTtlMs() {
  const raw = Number(process.env.RIESGO_PAIS_INTRADIARIO_TTL_MS)
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_RIESGO_PAIS_TTL_MS
}

/**
 * Normaliza paths de API:
 * - quita query
 * - `/foo/index.json` → `/foo` (rewrite de Cloudflare; puede apilarse)
 * - quita trailing slash (también después de `/index.json`, p. ej. `/foo/index.json/`)
 */
export function normalizeApiPath(urlPath) {
  let path = decodeURIComponent((urlPath ?? '/').split('?')[0] ?? '/')
  for (;;) {
    if (path.length > 1 && path.endsWith('/')) {
      path = path.slice(0, -1)
      continue
    }
    if (path.endsWith('/index.json')) {
      path = path.slice(0, -'/index.json'.length) || '/'
      continue
    }
    break
  }
  return path
}

/**
 * Registro genérico de endpoints dinámicos (PB + cache).
 * Agregar entradas acá a medida que se migren más paths fuera de JSON estático.
 */
export function getDefaultDynamicEndpoints() {
  const ttlMs = resolveTtlMs()
  return [
    {
      paths: ['/v1/finanzas/cauciones/ars'],
      cacheKey: 'v1/finanzas/cauciones/ars',
      ttlMs,
      load: loadCaucionesArs,
    },
    {
      paths: ['/v1/finanzas/cauciones/usd'],
      cacheKey: 'v1/finanzas/cauciones/usd',
      ttlMs,
      load: loadCaucionesUsd,
    },
    {
      paths: ['/v1/finanzas/indices/riesgo-pais/actual'],
      cacheKey: 'v1/finanzas/indices/riesgo-pais/actual',
      ttlMs: resolveRiesgoPaisTtlMs(),
      load: loadRiesgoPaisActual,
    },
  ]
}

export function findDynamicEndpoint(urlPath, endpoints) {
  const path = normalizeApiPath(urlPath)
  return (
    endpoints.find(endpoint =>
      endpoint.paths.some(candidate => normalizeApiPath(candidate) === path),
    ) ?? null
  )
}
