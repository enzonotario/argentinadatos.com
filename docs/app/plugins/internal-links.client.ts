import {
  normalizeInternalLink,
  normalizeRoutePath,
  OPERATIONS_PREFIX,
} from '#shared/site'

const SITE_ORIGIN = /^https?:\/\/(?:www\.)?argentinadatos\.com(?=\/)/

// v-openapi renders Markdown as raw HTML, so its links bypass the router.
export default defineNuxtPlugin(nuxtApp => {
  const router = useRouter()

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0) return
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return

    const anchor = (event.target as Element | null)?.closest?.('a')
    if (!anchor || anchor.hasAttribute('download')) return
    if (anchor.target && anchor.target !== '_self') return

    const href = anchor.getAttribute('href')
    if (!href || href.startsWith('#')) return

    const target = normalizeInternalLink(href).replace(SITE_ORIGIN, '')
    if (!target.startsWith('/') || target.startsWith('//')) return

    const url = new URL(target, window.location.origin)
    const path = normalizeRoutePath(url.pathname)
    const known =
      path === '/' ||
      path === '/docs' ||
      path === '/docs/sponsors' ||
      (path.startsWith(OPERATIONS_PREFIX) &&
        hasOperation(path.slice(OPERATIONS_PREFIX.length))) ||
      (path.startsWith('/docs/') && hasContent(path.slice('/docs/'.length)))
    if (!known) return

    event.preventDefault()
    nuxtApp.runWithContext(() =>
      router.push(`${url.pathname}${url.search}${url.hash}`),
    )
  })
})
