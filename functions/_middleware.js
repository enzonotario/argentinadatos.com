/**
 * Cloudflare Pages Functions: Markdown negotiation + agent-friendly 404s.
 * Docs host only (argentinadatos.com) — API is Coolify (api.argentinadatos.com).
 */
import {
  buildHomeMarkdown,
  buildHtmlError,
  buildMarkdownError,
} from './lib/agentic/errors.js'

function wantsMarkdown(request) {
  const accept = request.headers.get('Accept') || ''
  return /\btext\/markdown\b/i.test(accept) || /\btext\/x-markdown\b/i.test(accept)
}

function isDocumentPath(pathname) {
  if (pathname.startsWith('/v1/') || pathname.startsWith('/api/'))
    return false
  if (/\.(json|js|css|png|jpe?g|webp|svg|ico|woff2?|map|txt|xml)$/i.test(pathname))
    return false
  return true
}

export async function onRequest(context) {
  const { request, next } = context
  const url = new URL(request.url)
  const pathname = url.pathname || '/'
  const markdown = wantsMarkdown(request)

  if (markdown && (pathname === '/' || pathname === '/index.html')) {
    return new Response(buildHomeMarkdown(), {
      status: 200,
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Vary': 'Accept',
        'Cache-Control': 'public, max-age=60',
        'Access-Control-Allow-Origin': '*',
      },
    })
  }

  const response = await next()

  if (markdown && response.status === 200 && isDocumentPath(pathname)) {
    // Prefer sibling .md when VitePress / plugin emitted one; else leave HTML
    // only for paths we don't specially handle above.
    const mdUrl = pathname.endsWith('.html')
      ? pathname.replace(/\.html$/, '.md')
      : pathname.endsWith('/')
        ? `${pathname}index.md`
        : `${pathname}.md`
    try {
      const mdRes = await context.env.ASSETS.fetch(new URL(mdUrl, url.origin))
      if (mdRes.ok) {
        const body = await mdRes.text()
        if (body.trim().length > 0) {
          return new Response(body, {
            status: 200,
            headers: {
              'Content-Type': 'text/markdown; charset=utf-8',
              'Vary': 'Accept',
              'Cache-Control': 'public, max-age=60',
              'Access-Control-Allow-Origin': '*',
            },
          })
        }
      }
    }
    catch {
      // fall through
    }
  }

  if (response.status === 404 && isDocumentPath(pathname)) {
    if (markdown) {
      return new Response(buildMarkdownError(pathname), {
        status: 404,
        headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          'Vary': 'Accept',
          'Cache-Control': 'no-store',
          'Access-Control-Allow-Origin': '*',
        },
      })
    }
    return new Response(buildHtmlError(pathname), {
      status: 404,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Vary': 'Accept',
        'Cache-Control': 'no-store',
        'Access-Control-Allow-Origin': '*',
      },
    })
  }

  if (markdown || response.headers.get('Content-Type')?.includes('text/html')) {
    const headers = new Headers(response.headers)
    const vary = headers.get('Vary')
    if (!vary) headers.set('Vary', 'Accept')
    else if (!/\bAccept\b/i.test(vary)) headers.set('Vary', `${vary}, Accept`)
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    })
  }

  return response
}
