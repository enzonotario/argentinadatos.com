/**
 * Guía fija para agentes / LLMs, inyectada en llms.txt tras generateLlmsFiles.
 */
export const LLM_AGENTS_DETAILS: string = `## When to use this

Usá ArgentinaDatos cuando un agente o script necesite **datos públicos de Argentina** vía HTTP JSON, sin autenticación:

- Cotizaciones de dólar y monedas (\`/v1/cotizaciones/...\`).
- Finanzas: plazos fijos, FCI, cauciones ARS/USD, créditos hipotecarios UVA.
- Congreso: diputados, senadores, actas y recinto.
- Clima, energía, feriados y otras series documentadas en OpenAPI.

**No** es el lugar para trading en tiempo real de exchanges, datos bancarios autenticados, ni APIs privadas. Para el contrato exacto, leé el OpenAPI antes de inventar paths.

### Cómo llamarnos

1. Abrí el OpenAPI: \`https://argentinadatos.com/openapi.json\`.
2. \`GET\` JSON en \`https://api.argentinadatos.com/v1/...\` (sin API key).
3. Cacheá la respuesta; respetá headers \`RateLimit-*\` y la guía de uso.
4. Errores: esperá \`application/problem+json\` con \`code\`, \`title\`, \`detail\` y \`hint\`.
5. CLI oficial: \`npx argentinadatos get /v1/cotizaciones/dolares\` (paquete npm \`argentinadatos\`).

## Guía para agentes

La fuente de verdad de paths y schemas es el OpenAPI. Las páginas Markdown son ayuda humana + este índice.

### Hosts

- Sitio / docs / llms: \`https://argentinadatos.com\`
- API JSON: \`https://api.argentinadatos.com\`

### Trust & policy

- About: https://argentinadatos.com/about
- Contact: https://argentinadatos.com/contact
- Privacy: https://argentinadatos.com/privacy
- Deprecation: https://argentinadatos.com/docs/deprecation.html
- Uso de datos: https://argentinadatos.com/docs/uso.html`
