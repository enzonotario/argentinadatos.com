import { load, type CheerioAPI } from 'cheerio'
import type {
  CafecitoDonation,
  LatestCafecitosData,
} from '../../shared/cafecitos'

const TARGET_URL = 'https://cafecito.app/enzonotario'
const TIMEOUT_MS = 5000

function parseTopDonations($: CheerioAPI): CafecitoDonation[] {
  const results: CafecitoDonation[] = []

  // The "Top Donadores" header sits in the same container as the ranking list.
  $('header').each((_, el) => {
    const text = $(el).text().trim().toLowerCase()
    if (!text.includes('top donadores')) return

    const ul = $(el).closest('div').find('ul').first()
    ul.children('li').each((idx, li) => {
      // The first item is the table header.
      if (idx === 0) return

      const divs = $(li).find('div')
      const name = (divs.eq(1).text() || '').trim()
      const countText = (divs.eq(2).text() || '').trim()
      const num = parseInt(countText.replace(/[^\d]/g, ''), 10)

      if (name && Number.isFinite(num)) results.push({ name, count: num })
    })
  })

  return results
}

function parseLatestCoffees($: CheerioAPI): CafecitoDonation[] {
  const results: CafecitoDonation[] = []

  // Each donation is a section reading "<name> te compró X cafecito(s)".
  $('section').each((_, sec) => {
    const sectionText = $(sec).text().trim().toLowerCase()
    if (!sectionText.includes('te compró')) return

    const header = sectionText.split('cafecito')[0] ?? ''
    const name = header.replace('te compró', '').trim()
    if (!name) return

    const parts = name.split(' ')
    const lastPart = parts[parts.length - 1] ?? ''
    const num = parseInt(lastPart.replace(/[^\d]/g, ''), 10)
    const finalName = name.replace(lastPart, '').trim()

    results.push({
      name: finalName || 'Anónimo',
      count: Number.isFinite(num) && num > 0 ? num : 1,
    })
  })

  return results
}

export function emptyCafecitos(): LatestCafecitosData {
  return { latestCoffees: [], topDonations: [] }
}

export async function fetchLatestCafecitos(
  onError?: (error: unknown) => void,
): Promise<LatestCafecitosData> {
  try {
    const response = await fetch(TARGET_URL, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36',
        'Accept-Language': 'es-AR,es;q=0.9,en;q=0.8',
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)

    const html = await response.text()
    if (html.length < 1000) throw new Error('Empty or incomplete HTML')

    const $ = load(html)
    return {
      latestCoffees: parseLatestCoffees($),
      topDonations: parseTopDonations($),
    }
  } catch (error) {
    onError?.(error)
    return emptyCafecitos()
  }
}
