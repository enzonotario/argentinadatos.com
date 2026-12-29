import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '#shared/site'

function toPlainDescription(text: string) {
  const plain = text
    .replace(/<[^>]+>/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`#>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (plain.length <= 160) return plain
  const cut = plain.slice(0, 157)
  return `${cut.slice(0, cut.lastIndexOf(' ') > 100 ? cut.lastIndexOf(' ') : 157)}…`
}

export function useDocsSeo(options: {
  title: string
  description?: string
  path: string
}) {
  const description =
    toPlainDescription(options.description || '') || SITE_DESCRIPTION
  const canonical = `${SITE_URL}${encodeURI(options.path)}`
  const isSiteTitle = options.title === SITE_NAME

  useHead({
    title: options.title,
    ...(isSiteTitle ? { titleTemplate: '%s' } : {}),
    link: [{ rel: 'canonical', href: canonical }],
  })

  useSeoMeta({
    description,
    ogTitle: isSiteTitle ? options.title : `${options.title} | ${SITE_NAME}`,
    ogDescription: description,
    ogUrl: canonical,
  })
}
