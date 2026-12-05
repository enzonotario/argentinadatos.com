const API_BASE = 'https://api.argentinadatos.com'
const OPENAPI_URL = 'https://argentinadatos.com/openapi.json'

function printHelp() {
  console.log(`argentinadatos — CLI oficial de https://argentinadatos.com

Uso:
  argentinadatos get [path]
  argentinadatos openapi
  argentinadatos --help

Ejemplos:
  argentinadatos get
  argentinadatos get /v1/cotizaciones/dolares
  argentinadatos get /v1/finanzas/cauciones/ars
  argentinadatos openapi

La API es JSON (estático + algunos endpoints dinámicos) sin autenticación.
Preferí siempre el OpenAPI: ${OPENAPI_URL}
`)
}

function normalizePath(path) {
  if (!path || path === '/')
    return '/v1/estado'
  return path.startsWith('/') ? path : `/${path}`
}

async function getJson(url) {
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
  })
  const text = await res.text()
  let body
  try {
    body = JSON.parse(text)
  }
  catch {
    body = text
  }
  if (!res.ok) {
    const detail = typeof body === 'object' ? JSON.stringify(body) : text
    throw new Error(`HTTP ${res.status} ${url}\n${detail}`)
  }
  return body
}

/**
 * @param {string[]} argv
 */
export async function main(argv) {
  const [cmd = 'get', ...rest] = argv
  if (cmd === '--help' || cmd === '-h' || cmd === 'help') {
    printHelp()
    return
  }

  if (cmd === 'openapi') {
    const data = await getJson(OPENAPI_URL)
    console.log(JSON.stringify(data, null, 2))
    return
  }

  if (cmd === 'get') {
    const path = normalizePath(rest[0])
    const data = await getJson(`${API_BASE}${path}`)
    console.log(JSON.stringify(data, null, 2))
    return
  }

  printHelp()
  process.exitCode = 1
}
