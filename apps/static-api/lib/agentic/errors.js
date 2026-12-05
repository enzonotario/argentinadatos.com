/**
 * Structured error bodies for agents (JSON problem details + Markdown 404).
 */

export const DOCS_HOME = 'https://argentinadatos.com/docs/'
export const LLMS_TXT = 'https://argentinadatos.com/llms.txt'
export const SITEMAP = 'https://argentinadatos.com/sitemap.xml'
export const OPENAPI = 'https://argentinadatos.com/openapi.json'
export const API_HOME = 'https://api.argentinadatos.com'

/**
 * @param {string} pathname
 * @param {{ status?: number, code?: string, title?: string, hint?: string, detail?: string }} [options]
 */
export function buildJsonError(pathname, options = {}) {
  const status = options.status ?? 404
  const code = options.code ?? 'not_found'
  const title = options.title ?? 'Not Found'
  const hint = options.hint ?? (
    `Consultá el OpenAPI en ${OPENAPI}, el índice para agentes en ${LLMS_TXT}, `
    + `o la documentación en ${DOCS_HOME}.`
  )
  const detail = options.detail ?? (
    `No hay un recurso en ${pathname}. ArgentinaDatos sirve JSON estático (y algunos endpoints dinámicos) bajo /v1/*; el path solicitado no existe.`
  )

  return {
    type: `https://argentinadatos.com/docs/uso.html#error-${code}`,
    title,
    status,
    detail,
    instance: pathname,
    code,
    hint,
  }
}

/**
 * @param {string} pathname
 */
export function buildMarkdownError(pathname) {
  return [
    '# 404 — Página no encontrada',
    '',
    `No existe un documento en \`${pathname}\`.`,
    '',
    '## Qué hacer',
    '',
    `- Documentación: ${DOCS_HOME}`,
    `- Índice para agentes (llms.txt): ${LLMS_TXT}`,
    `- Sitemap: ${SITEMAP}`,
    `- OpenAPI: ${OPENAPI}`,
    `- API JSON: ${API_HOME}/v1/...`,
    '',
    'Preferí siempre el OpenAPI antes de inventar paths.',
    '',
  ].join('\n')
}

/**
 * @param {string} pathname
 */
export function buildHtmlError(pathname) {
  const safePath = pathname.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
  return `<!DOCTYPE html>
<html lang="es-AR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>404 — No encontrado | ArgentinaDatos</title>
  <meta name="robots" content="noindex">
</head>
<body>
  <main>
    <h1>404 — Página no encontrada</h1>
    <p>No existe un documento en <code>${safePath}</code>.</p>
    <p>Recursos útiles:</p>
    <ul>
      <li><a href="${DOCS_HOME}">Documentación</a></li>
      <li><a href="${LLMS_TXT}">llms.txt para agentes</a></li>
      <li><a href="${SITEMAP}">Sitemap</a></li>
      <li><a href="${OPENAPI}">OpenAPI</a></li>
    </ul>
  </main>
</body>
</html>
`
}

/**
 * Homepage Markdown for Accept: text/markdown negotiation.
 */
export function buildHomeMarkdown() {
  return [
    '# ArgentinaDatos',
    '',
    'API pública de datos de Argentina: cotizaciones, finanzas, congreso, clima, energía y más.',
    '',
    '## When to use this',
    '',
    '- Cotizaciones de dólar y monedas en Argentina.',
    '- Tasas, plazos fijos, FCI, cauciones y créditos hipotecarios UVA.',
    '- Datos de Diputados y Senadores.',
    '- Series públicas sin autenticación vía `GET` JSON.',
    '',
    '## Cómo llamarnos',
    '',
    '1. Leé el OpenAPI: https://argentinadatos.com/openapi.json',
    '2. `GET https://api.argentinadatos.com/v1/...` (sin API key).',
    '3. Cacheá respuestas; respetá headers `RateLimit-*`.',
    '4. CLI: `npx argentinadatos get /v1/cotizaciones/dolares`.',
    '',
    '## Enlaces',
    '',
    `- Docs: ${DOCS_HOME}`,
    `- llms.txt: ${LLMS_TXT}`,
    `- About: https://argentinadatos.com/about`,
    `- Contact: https://argentinadatos.com/contact`,
    `- Privacy: https://argentinadatos.com/privacy`,
    `- Deprecation: https://argentinadatos.com/docs/deprecation.html`,
    '',
  ].join('\n')
}
