import { createServer } from 'node:http'
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { clearCache, getCached, setCached } from './dynamic/cache.js'
import {
  findDynamicEndpoint,
  getDefaultDynamicEndpoints,
  normalizeApiPath,
} from './dynamic/registry.js'
import { buildJsonError } from './lib/agentic/errors.js'

const RATE_LIMIT_HEADERS = {
  'RateLimit-Limit': '100000',
  'RateLimit-Remaining': '99999',
  'RateLimit-Reset': '60',
  'RateLimit-Policy': '100000;w=86400',
}

const MIME_TYPES = {
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
}

function sendJson(res, status, body, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    ...RATE_LIMIT_HEADERS,
    ...extraHeaders,
  })
  res.end(JSON.stringify(body))
}

function sendProblem(res, status, pathname, options = {}) {
  const body = buildJsonError(pathname, { status, ...options })
  res.writeHead(status, {
    'Content-Type': 'application/problem+json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    ...RATE_LIMIT_HEADERS,
    ...(status === 429 ? { 'Retry-After': '60' } : {}),
  })
  res.end(JSON.stringify(body))
}

function resolveFilePath(staticDir, urlPath) {
  const root = resolve(staticDir)
  const normalized = normalizeApiPath(urlPath)
  const relative = normalized.replace(/^\/+/, '')

  const candidates = relative
    ? [relative, join(relative, 'index.json')]
    : ['index.json']

  for (const candidate of candidates) {
    const absolute = resolve(root, candidate)
    if (!absolute.startsWith(root)) continue
    if (existsSync(absolute) && statSync(absolute).isFile()) {
      return absolute
    }
  }

  return null
}

async function handleDynamicEndpoint(endpoint, res) {
  const fresh = getCached(endpoint.cacheKey)
  if (fresh) {
    sendJson(res, 200, fresh, {
      'Cache-Control': `public, max-age=${Math.floor(endpoint.ttlMs / 1000)}`,
      'X-Cache': 'HIT',
    })
    return
  }

  try {
    const data = await endpoint.load()
    setCached(endpoint.cacheKey, data, endpoint.ttlMs)
    sendJson(res, 200, data, {
      'Cache-Control': `public, max-age=${Math.floor(endpoint.ttlMs / 1000)}`,
      'X-Cache': 'MISS',
    })
  } catch (err) {
    console.error('[Server] Dynamic endpoint error:', endpoint.cacheKey, err)
    const stale = getCached(endpoint.cacheKey, { allowStale: true })
    if (stale) {
      sendJson(res, 200, stale, {
        'Cache-Control': 'public, max-age=60',
        'X-Cache': 'STALE',
      })
      return
    }
    sendProblem(res, 502, endpoint.paths?.[0] || '/', {
      code: 'internal_error',
      title: 'Bad Gateway',
      detail: String(err?.message || err).slice(0, 300),
    })
  }
}

async function handleRequest(staticDir, dynamicEndpoints, req, res, isReady) {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    })
    res.end()
    return
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendProblem(res, 405, req.url ?? '/', {
      code: 'method_not_allowed',
      title: 'Method Not Allowed',
      detail: 'La API solo admite GET y HEAD.',
    })
    return
  }

  const url = req.url ?? '/'
  const pathname = url.split('?')[0] || '/'

  if (url === '/health' || url === '/health/') {
    if (!isReady()) {
      sendJson(res, 503, { status: 'draining' })
      return
    }
    sendJson(res, 200, { status: 'ok' })
    return
  }

  if (!isReady()) {
    sendProblem(res, 503, pathname, {
      code: 'internal_error',
      title: 'Service Unavailable',
      detail: 'El servicio no acepta tráfico en este momento.',
    })
    return
  }

  const dynamic = findDynamicEndpoint(url, dynamicEndpoints)
  if (dynamic) {
    await handleDynamicEndpoint(dynamic, res)
    return
  }

  const filePath = resolveFilePath(staticDir, url)
  if (!filePath) {
    sendProblem(res, 404, pathname, { code: 'not_found', title: 'Not Found' })
    return
  }

  const ext = filePath.slice(filePath.lastIndexOf('.'))
  const contentType = MIME_TYPES[ext] ?? 'application/octet-stream'
  const body = readFileSync(filePath)

  res.writeHead(200, {
    'Content-Type': contentType,
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'public, max-age=60',
    ...RATE_LIMIT_HEADERS,
  })
  res.end(req.method === 'HEAD' ? undefined : body)
}

/**
 * @param {string} staticDir
 * @param {number} port
 * @param {{ dynamicEndpoints?: Array, shutdownTimeoutMs?: number }} [options]
 */
export function startStaticServer(staticDir, port, options = {}) {
  if (!existsSync(staticDir)) {
    mkdirSync(staticDir, { recursive: true })
  }

  const dynamicEndpoints =
    options.dynamicEndpoints ?? getDefaultDynamicEndpoints()
  const shutdownTimeoutMs = options.shutdownTimeoutMs ?? 10_000

  let accepting = true
  const isReady = () => accepting

  const server = createServer((req, res) => {
    handleRequest(staticDir, dynamicEndpoints, req, res, isReady).catch(err => {
      console.error('[Server] Request error:', err)
      sendProblem(res, 500, req.url ?? '/', {
        code: 'internal_error',
        title: 'Internal Server Error',
        detail: 'Error interno inesperado.',
      })
    })
  })

  // Evita que conexiones keep-alive frenen el drain en deploy.
  server.keepAliveTimeout = 5_000
  server.headersTimeout = 6_000

  function shutdown(signal) {
    if (!accepting) return
    accepting = false
    console.log(`[Server] ${signal} received, draining...`)

    server.close(err => {
      if (err) {
        console.error('[Server] Error during shutdown:', err)
        process.exit(1)
      }
      console.log('[Server] Shutdown complete')
      process.exit(0)
    })

    setTimeout(() => {
      console.error('[Server] Forced shutdown after timeout')
      process.exit(1)
    }, shutdownTimeoutMs).unref()
  }

  process.once('SIGTERM', () => shutdown('SIGTERM'))
  process.once('SIGINT', () => shutdown('SIGINT'))

  server.listen(port, () => {
    console.log(`[Server] Serving static API from ${staticDir} on port ${port}`)
  })

  return server
}

export { clearCache }
