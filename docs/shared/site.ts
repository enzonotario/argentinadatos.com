export const SITE_URL = 'https://argentinadatos.com'
export const SITE_NAME = 'ArgentinaDatos API'
export const SITE_DESCRIPTION =
  'API pública de datos de Argentina: cotizaciones, finanzas, congreso y más'
export const GITHUB_URL = 'https://github.com/enzonotario/argentinadatos.com'
export const LICENSE_URL = `${GITHUB_URL}/blob/main/LICENSE`

export const OPERATIONS_PREFIX = '/docs/operations/'
export const DATA_PREFIX = '/_docs'

export function operationRoute(operationId: string): string {
  return `${OPERATIONS_PREFIX}${operationId}`
}

export function operationDataUrl(operationId: string): string {
  return `${DATA_PREFIX}/operations/${encodeURIComponent(operationId)}.json`
}

export function contentDataUrl(slug: string): string {
  return `${DATA_PREFIX}/content/${encodeURIComponent(slug)}.json`
}

export const INTRO_DATA_URL = `${DATA_PREFIX}/intro.json`
export const SEARCH_DATA_URL = `${DATA_PREFIX}/search.json`

export function decodePath(path: string): string {
  try {
    return decodeURIComponent(path)
  } catch {
    return path
  }
}

export function normalizeRoutePath(path: string): string {
  const decoded = decodePath(path)
  return decoded.length > 1 && decoded.endsWith('/')
    ? decoded.slice(0, -1)
    : decoded
}

const INTERNAL_HTML_LINK =
  /^(https?:\/\/(?:www\.)?argentinadatos\.com)?(\/[^?#]*?)\.html(?=$|[?#])/

const RELATIVE_HTML_LINK = /^((?![a-z][\w+.-]*:|\/|#)[^?#]*?)\.html(?=$|[?#])/i

export function normalizeInternalLink(href: string): string {
  if (INTERNAL_HTML_LINK.test(href)) {
    return href.replace(
      INTERNAL_HTML_LINK,
      (_match, origin: string | undefined, path: string) => {
        const clean = path.replace(/(^|\/)index$/, '')
        return `${origin ?? ''}${clean || '/'}`
      },
    )
  }
  return href.replace(RELATIVE_HTML_LINK, '$1')
}

const EMBEDDED_HTML_LINK =
  /(^|[\s(["'<=])((?:https?:\/\/(?:www\.)?argentinadatos\.com)?\/[^\s()[\]"'<>?#]*?)\.html(?=$|[\s)\]"'<>?#,.;])/g

export function normalizeLinksInText(text: string): string {
  return text.replace(
    EMBEDDED_HTML_LINK,
    (_match, before: string, path: string) =>
      `${before}${normalizeInternalLink(`${path}.html`)}`,
  )
}

export function normalizeLinksDeep<T>(value: T): T {
  if (typeof value === 'string') {
    return (value.includes('.html') ? normalizeLinksInText(value) : value) as T
  }
  if (Array.isArray(value)) return value.map(normalizeLinksDeep) as T
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [
        key,
        normalizeLinksDeep(child),
      ]),
    ) as T
  }
  return value
}
