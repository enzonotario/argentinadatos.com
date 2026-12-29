const STOP_WORDS = new Set(
  (
    'a al algo ante antes aqui asi aun cada como con contra cual cuando de del desde donde ' +
    'e el ella ellas ello ellos en entre era es esa esas ese eso esos esta estas este esto estos ' +
    'fue ha han hay la las le les lo los mas me mi muy ni no nos o os para ' +
    'pero por porque que quien se sea segun ser si sin sobre son su sus tal tambien te tiene ' +
    'tu u un una unas uno unos y ya yo'
  ).split(' '),
)

/** Lowercases and strips diacritics, so ñ becomes n. */
export function foldText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

/** Light plural folding: dolares, dolar and feriado, feriados share a stem. */
export function stemTerm(term: string): string {
  if (term.length <= 3 || /\d/.test(term)) return term
  let stem = term
  if (stem.endsWith('s') && !stem.endsWith('ss')) stem = stem.slice(0, -1)
  if (stem.length > 3 && stem.endsWith('e')) stem = stem.slice(0, -1)
  return stem
}

const WORD = /[\p{L}\p{N}\u0300-\u036f]+/gu
const CAMEL_BOUNDARY =
  /(?<=[\p{Ll}\p{N}])(?=\p{Lu})|(?<=\p{Lu})(?=\p{Lu}\p{Ll})/u

export interface TokenSpan {
  term: string
  raw: string
  start: number
  end: number
  /** Terms of the camelCase compound this span was split from. */
  compound?: string[]
}

export function processTerm(raw: string): string | null {
  const folded = foldText(raw)
  if (!folded || STOP_WORDS.has(folded)) return null
  return stemTerm(folded)
}

/** Splits text into normalized terms while keeping their original offsets. */
export function tokenSpans(text: string): TokenSpan[] {
  const spans: TokenSpan[] = []
  for (const match of text.matchAll(WORD)) {
    let offset = match.index!
    const parts = match[0].split(CAMEL_BOUNDARY)
    const compound =
      parts.length > 1
        ? parts.flatMap(part => processTerm(part) ?? [])
        : undefined
    for (const part of parts) {
      const start = offset
      offset += part.length
      const term = processTerm(part)
      if (!term) continue
      const span: TokenSpan = { term, raw: part, start, end: offset }
      if (compound && compound.length > 1) span.compound = compound
      spans.push(span)
    }
  }
  return spans
}

export function tokenize(text: string): string[] {
  return tokenSpans(text).map(span => span.term)
}
