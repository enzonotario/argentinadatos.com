import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { MDCElement, MDCNode, MDCRoot } from '@nuxtjs/mdc'
import { parseMarkdown } from '@nuxtjs/mdc/runtime'
import { normalizeInternalLink } from '../../shared/site'

export interface ContentPage {
  title: string
  description: string
  body: MDCRoot
}

function textOf(node: MDCNode): string {
  if (node.type === 'text') return node.value
  if (node.type === 'element') return node.children.map(textOf).join('')
  return ''
}

function transform(node: MDCNode) {
  if (node.type !== 'element') return
  node.children.forEach(transform)

  if (node.tag === 'a' && typeof node.props?.href === 'string') {
    node.props.href = normalizeInternalLink(node.props.href)
  }

  if (/^h[1-6]$/.test(node.tag) && node.props?.id) {
    const anchor: MDCElement = {
      type: 'element',
      tag: 'a',
      props: {
        class: 'header-anchor',
        href: `#${node.props.id}`,
        'aria-label': `Enlace a ${textOf(node)}`,
      },
      children: [{ type: 'text', value: '\u200B' }],
    }
    node.props.tabindex = -1
    node.children.push(anchor)
  }
}

export async function loadContent(slug: string): Promise<ContentPage | null> {
  if (!/^[a-z0-9-]+$/.test(slug)) return null
  let source: string
  try {
    source = await readFile(
      join(docsRootDir(), 'content', `${slug}.md`),
      'utf8',
    )
  } catch {
    return null
  }
  const parsed = await parseMarkdown(source, { toc: false })
  parsed.body.children.forEach(transform)
  return {
    title: parsed.data.title || slug,
    description: parsed.data.description || '',
    body: parsed.body,
  }
}
