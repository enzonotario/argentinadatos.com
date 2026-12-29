import type { SearchResult } from 'minisearch'
import MiniSearch from 'minisearch'
import { foldText, tokenize, tokenSpans } from './normalize'
import { synonyms } from './synonyms'
import type { SearchDocument, SearchIndex } from './types'

const FIELD_WEIGHTS = {
  title: 100,
  path: 60,
  tags: 40,
  params: 25,
  fields: 25,
  description: 15,
  sources: 8,
} as const

type FieldName = keyof typeof FIELD_WEIGHTS
const FIELDS = Object.keys(FIELD_WEIGHTS) as FieldName[]

const PREFIX_WEIGHT = 0.75
const FUZZY_WEIGHT = 0.2
const SYNONYM_WEIGHT = 0.85
// A part of a camelCase compound weighs less than a whole word.
const COMPOUND_PART_WEIGHT = 0.5
const EXACT_TITLE_BONUS = 1000
const EXACT_PATH_BONUS = 500

export interface HighlightSegment {
  text: string
  match: boolean
}

export interface MatchContext {
  label: string
  segments: HighlightSegment[]
}

export interface SearchHit {
  document: SearchDocument
  score: number
  title: HighlightSegment[]
  path?: HighlightSegment[]
  context?: MatchContext
}

export interface SearchEngine {
  search(query: string, limit?: number): SearchHit[]
  suggestions(): SearchHit[]
}

const SUGGESTED = [
  'get-cotizaciones-dolares',
  'get-finanzas-indices-inflacion',
  'get-finanzas-tasas-plazo-fijo',
  'get-feriados',
  'get-finanzas-indices-riesgo-pais',
  'get-finanzas-indices-uva',
]

function fieldTexts(document: SearchDocument): Record<FieldName, string> {
  if (document.kind === 'page') {
    return {
      title: document.title,
      path: document.to.split('#')[0]!.replace(/^\/docs\/?/, ''),
      tags: document.to.includes('#') ? document.group : '',
      params: '',
      fields: '',
      description: document.content ?? '',
      sources: '',
    }
  }
  const tags = new Set([...document.group.split(' · '), ...document.tags])
  const pathTerms = `${document.path} ${document.operationId.replace(/^get-/, '')}`
  return {
    title: document.sidebar
      ? `${document.title} ${document.sidebar}`
      : document.title,
    path: pathTerms,
    tags: [...tags].join(' '),
    params: (document.params ?? [])
      .map(
        ([name, description = '', values = []]) =>
          `${name} ${description} ${values.join(' ')}`,
      )
      .join(' '),
    fields: (document.fields ?? [])
      .map(([name, description = '']) => `${name} ${description}`)
      .join(' '),
    description: document.description ?? '',
    sources: (document.sources ?? []).join(' '),
  }
}

/** Terms that only occur as parts of camelCase compounds in a text. */
function compoundParts(text: string): Map<string, string[][]> | undefined {
  const spans = tokenSpans(text)
  if (!spans.some(span => span.compound)) return undefined
  const whole = new Set<string>()
  const parts = new Map<string, string[][]>()
  for (const span of spans) {
    if (!span.compound) {
      whole.add(span.term)
      continue
    }
    const compounds = parts.get(span.term)
    if (compounds) compounds.push(span.compound)
    else parts.set(span.term, [span.compound])
  }
  for (const term of whole) parts.delete(term)
  return parts.size ? parts : undefined
}

interface QueryToken {
  term: string
  length: number
}

interface Alternative {
  tokens: QueryToken[]
  weight: number
}

interface Clause {
  alternatives: Alternative[]
}

function queryTokens(text: string): QueryToken[] {
  return tokenSpans(text).map(span => ({
    term: span.term,
    length: foldText(span.raw).length,
  }))
}

const synonymTable = synonyms
  .flatMap(entry =>
    entry.from.map(phrase => ({
      from: tokenize(phrase),
      to: entry.to.map(queryTokens).filter(tokens => tokens.length > 0),
    })),
  )
  .filter(entry => entry.from.length > 0)
  .sort((a, b) => b.from.length - a.from.length)

const keyOf = (tokens: QueryToken[]) =>
  tokens.map(token => token.term).join(' ')

function parseQuery(tokens: QueryToken[]): Clause[] {
  const clauses: Clause[] = []
  for (let i = 0; i < tokens.length;) {
    const entry = synonymTable.find(candidate =>
      candidate.from.every((term, offset) => tokens[i + offset]?.term === term),
    )
    const length = entry?.from.length ?? 1
    const original = tokens.slice(i, i + length)
    const seen = new Set([keyOf(original)])
    const alternatives: Alternative[] = [{ tokens: original, weight: 1 }]
    for (const target of entry?.to ?? []) {
      const key = keyOf(target)
      if (seen.has(key)) continue
      seen.add(key)
      alternatives.push({ tokens: target, weight: SYNONYM_WEIGHT })
    }
    clauses.push({ alternatives })
    i += length
  }
  return clauses
}

function fuzzyDistance({ term, length }: QueryToken): number | false {
  if (length < 4 || /\d/.test(term)) return false
  return term.length >= 7 ? 2 : 1
}

interface TermMatch {
  score: number
  fuzzy: boolean
  bm25: number
  terms: string[]
  fields: Set<FieldName>
}

function matchQuality(query: string, matched: string): number {
  if (matched === query) return 1
  if (matched.startsWith(query))
    return PREFIX_WEIGHT * (0.6 + 0.4 * (query.length / matched.length))
  return matched[0] === query[0] ? FUZZY_WEIGHT : FUZZY_WEIGHT / 2
}

export function highlight(
  text: string,
  terms: Set<string>,
): HighlightSegment[] {
  const segments: HighlightSegment[] = []
  let cursor = 0
  for (const span of tokenSpans(text)) {
    if (!terms.has(span.term)) continue
    if (span.start > cursor)
      segments.push({ text: text.slice(cursor, span.start), match: false })
    const previous = segments.at(-1)
    if (previous?.match && span.start === cursor)
      previous.text += text.slice(span.start, span.end)
    else segments.push({ text: text.slice(span.start, span.end), match: true })
    cursor = span.end
  }
  if (cursor < text.length)
    segments.push({ text: text.slice(cursor), match: false })
  return segments
}

function countMatches(text: string, terms: Set<string>): number {
  const found = new Set<string>()
  for (const term of tokenize(text)) if (terms.has(term)) found.add(term)
  return found.size
}

function excerpt(text: string, terms: Set<string>, size = 140): string {
  if (text.length <= size) return text
  const first = tokenSpans(text).find(span => terms.has(span.term))
  let start = Math.max(0, (first?.start ?? 0) - 40)
  if (start > 0) {
    const space = text.indexOf(' ', start)
    start = space >= 0 && space < (first?.start ?? 0) ? space + 1 : start
  }
  let end = Math.min(text.length, start + size)
  if (end < text.length) {
    const space = text.lastIndexOf(' ', end)
    if (space > start) end = space
  }
  return `${start > 0 ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`
}

function bestOf<T>(items: T[], score: (item: T) => number): T | undefined {
  let best: T | undefined
  let bestScore = 0
  for (const item of items) {
    const value = score(item)
    if (value > bestScore) {
      best = item
      bestScore = value
    }
  }
  return best
}

function describeMatch(
  document: SearchDocument,
  fields: Set<FieldName>,
  terms: Set<string>,
): MatchContext | undefined {
  const make = (label: string, text: string): MatchContext => ({
    label,
    segments: highlight(text, terms),
  })

  if (document.kind === 'page') {
    if (fields.has('tags') && countMatches(document.group, terms))
      return make('Página', document.group)
    if (document.content && countMatches(document.content, terms))
      return make('Contenido', excerpt(document.content, terms))
    return undefined
  }

  if (fields.has('tags')) {
    const tag = bestOf([document.group, ...document.tags], text =>
      countMatches(text, terms),
    )
    if (tag) return make('Categoría', tag)
  }

  const param = fields.has('params')
    ? bestOf(
        document.params ?? [],
        ([name, description = '', values = []]) =>
          countMatches(name, terms) * 3 +
          countMatches(values.join(' '), terms) * 2 +
          countMatches(description, terms),
      )
    : undefined
  const field = fields.has('fields')
    ? bestOf(
        document.fields ?? [],
        ([name, description = '']) =>
          countMatches(name, terms) * 3 + countMatches(description, terms),
      )
    : undefined

  const paramScore = param
    ? countMatches(param[0], terms) * 3 +
      countMatches((param[2] ?? []).join(' '), terms) * 2 +
      countMatches(param[1] ?? '', terms)
    : 0
  const fieldScore = field
    ? countMatches(field[0], terms) * 3 + countMatches(field[1] ?? '', terms)
    : 0

  if (param && paramScore >= fieldScore) {
    const [name, description = '', values = []] = param
    const matchedValues = values.filter(value => countMatches(value, terms))
    const detail = matchedValues.length
      ? `valores posibles: ${matchedValues.join(', ')}`
      : excerpt(description, terms, 110)
    return make('Parámetro', detail ? `${name} — ${detail}` : name)
  }
  if (field) {
    const [name, description = ''] = field
    return make(
      'Campo de respuesta',
      description ? `${name} — ${excerpt(description, terms, 110)}` : name,
    )
  }
  if (fields.has('description') && document.description)
    return make('Descripción', excerpt(document.description, terms))
  if (fields.has('sources')) {
    const source = bestOf(document.sources ?? [], text =>
      countMatches(text, terms),
    )
    if (source) return make('Fuente de datos', source)
  }
  return undefined
}

function normalizeKey(text: string): string {
  return tokenize(text).join(' ')
}

function pathKey(text: string): string {
  return foldText(text)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export function createSearchEngine(index: SearchIndex): SearchEngine {
  const documents = index.documents
  const texts = documents.map(fieldTexts)
  const titleKeys = documents.map(document => {
    const keys = [normalizeKey(document.title)]
    if (document.kind === 'operation' && document.sidebar)
      keys.push(normalizeKey(document.sidebar))
    return keys
  })
  const pathKeys = documents.map(document =>
    document.kind === 'operation'
      ? [
          pathKey(document.path),
          pathKey(document.path.replace(/^\/v1/, '')),
          pathKey(document.operationId),
        ]
      : [],
  )

  const mini = new MiniSearch<number>({
    fields: FIELDS,
    extractField: (id, field) =>
      field === 'id'
        ? (id as unknown as string)
        : texts[id]![field as FieldName],
    tokenize,
    processTerm: term => term,
    searchOptions: {
      boost: FIELD_WEIGHTS,
      weights: { prefix: 0.5, fuzzy: 0.1 },
      tokenize: text => [text],
      processTerm: term => term,
    },
  })
  mini.addAll(documents.map((_, id) => id))

  const compounds = texts.map(fields => {
    const byField: Partial<Record<FieldName, Map<string, string[][]>>> = {}
    for (const field of FIELDS) {
      const parts = compoundParts(fields[field])
      if (parts) byField[field] = parts
    }
    return byField
  })

  function termWeight(
    id: number,
    field: FieldName,
    term: string,
    queryTerms: readonly string[],
  ): number {
    const sources = compounds[id]![field]?.get(term)
    if (!sources) return 1
    // Typing the whole compound still counts as a whole-word match.
    const covered = sources.some(compound =>
      compound.every(part => queryTerms.some(query => part.startsWith(query))),
    )
    return covered ? 1 : COMPOUND_PART_WEIGHT
  }

  function searchTerm(
    token: QueryToken,
    exactOnly: boolean,
    queryTerms: readonly string[],
  ): Map<number, TermMatch> {
    const results: SearchResult[] = mini.search(token.term, {
      prefix: !exactOnly,
      fuzzy: exactOnly ? false : fuzzyDistance(token),
    })
    const matches = new Map<number, TermMatch>()
    for (const result of results) {
      let score = 0
      const fields = new Set<FieldName>()
      const terms: string[] = []
      for (const [matched, names] of Object.entries(result.match)) {
        const quality = matchQuality(token.term, matched)
        terms.push(matched)
        for (const name of names as FieldName[]) {
          fields.add(name)
          const weight = termWeight(result.id, name, matched, queryTerms)
          score = Math.max(score, FIELD_WEIGHTS[name] * quality * weight)
        }
      }
      const fuzzy = !terms.some(term => term.startsWith(token.term))
      matches.set(result.id, {
        score,
        fuzzy,
        bm25: result.score,
        terms,
        fields,
      })
    }
    return matches
  }

  function searchAlternative(
    alternative: Alternative,
    queryTerms: readonly string[],
  ): Map<number, TermMatch> {
    const exactOnly = alternative.weight < 1
    const terms = [
      ...queryTerms,
      ...alternative.tokens.map(token => token.term),
    ]
    const perTerm = alternative.tokens.map(token =>
      searchTerm(token, exactOnly, terms),
    )
    const [first, ...rest] = perTerm
    const combined = new Map<number, TermMatch>()
    for (const [id, match] of first!) {
      const others = rest.map(map => map.get(id))
      if (others.some(other => !other)) continue
      const all = [match, ...(others as TermMatch[])]
      combined.set(id, {
        fuzzy: all.some(item => item.fuzzy),
        score:
          (all.reduce((sum, item) => sum + item.score, 0) / all.length) *
          alternative.weight,
        bm25:
          all.reduce((sum, item) => sum + item.bm25, 0) * alternative.weight,
        terms: all.flatMap(item => item.terms),
        fields: new Set(all.flatMap(item => [...item.fields])),
      })
    }
    return combined
  }

  function searchClause(
    clause: Clause,
    queryTerms: readonly string[],
  ): Map<number, TermMatch> {
    const best = new Map<number, TermMatch>()
    for (const alternative of clause.alternatives) {
      for (const [id, match] of searchAlternative(alternative, queryTerms)) {
        const current = best.get(id)
        if (!current) {
          best.set(id, match)
          continue
        }
        const winner = match.score > current.score ? match : current
        best.set(id, {
          ...winner,
          terms: [...current.terms, ...match.terms],
          fields: new Set([...current.fields, ...match.fields]),
        })
      }
    }
    return best
  }

  function search(query: string, limit = 30): SearchHit[] {
    const tokens = queryTokens(query)
    if (!tokens.length) return []
    const queryTerms = tokens.map(token => token.term)
    const clauses = parseQuery(tokens).map(clause =>
      searchClause(clause, queryTerms),
    )

    let ids = [...clauses[0]!.keys()].filter(id =>
      clauses.every(clause => clause.has(id)),
    )
    if (!ids.length && clauses.length > 1)
      ids = [...new Set(clauses.flatMap(clause => [...clause.keys()]))]

    const queryKey = keyOf(tokens)
    const queryPath = pathKey(query)

    const ranked = ids.map(id => {
      const matches = clauses.flatMap(clause => clause.get(id) ?? [])
      const document = documents[id]!
      let score = matches.reduce((sum, match) => sum + match.score, 0)
      const fuzzy = matches.some(match => match.fuzzy)
      const bm25 = matches.reduce((sum, match) => sum + match.bm25, 0)
      // BM25 only breaks ties inside a ranking tier.
      score += Math.min(bm25 / 1000, 3)
      const titleMatches = matches.filter(match =>
        match.fields.has('title'),
      ).length
      if (titleMatches) {
        const length = Math.max(1, titleKeys[id]![0]!.split(' ').length)
        score += 4 * Math.min(1, titleMatches / length)
      }
      if (titleKeys[id]!.includes(queryKey)) score += EXACT_TITLE_BONUS
      if (pathKeys[id]!.includes(queryPath)) score += EXACT_PATH_BONUS
      if (document.kind === 'operation') {
        const depth = document.path.split('/').length
        score -= depth * 0.2
      }
      return { id, score, matches, fuzzy }
    })

    ranked.sort((a, b) => b.score - a.score || a.id - b.id)
    // Typo matches only add noise once several solid matches exist.
    const solid = ranked.filter(item => !item.fuzzy).length
    const visible = solid >= 3 ? ranked.filter(item => !item.fuzzy) : ranked

    return visible.slice(0, limit).map(({ id, score, matches }) => {
      const document = documents[id]!
      const terms = new Set(matches.flatMap(match => match.terms))
      const hit: SearchHit = {
        document,
        score,
        title: highlight(document.title, terms),
      }
      if (document.kind === 'operation')
        hit.path = highlight(document.path, terms)

      const outside = matches.filter(
        match => !match.fields.has('title') && !match.fields.has('path'),
      )
      if (outside.length) {
        hit.context = describeMatch(
          document,
          new Set(outside.flatMap(match => [...match.fields])),
          new Set(outside.flatMap(match => match.terms)),
        )
      } else if (
        document.kind === 'operation' &&
        document.sidebar &&
        !countMatches(document.title, terms) &&
        countMatches(document.sidebar, terms)
      ) {
        hit.context = {
          label: 'Menú',
          segments: highlight(document.sidebar, terms),
        }
      }
      return hit
    })
  }

  function suggestions(): SearchHit[] {
    const plain = (document: SearchDocument): SearchHit => ({
      document,
      score: 0,
      title: [{ text: document.title, match: false }],
      ...(document.kind === 'operation'
        ? { path: [{ text: document.path, match: false }] }
        : {}),
    })
    const operations = SUGGESTED.flatMap(
      id =>
        documents.find(
          document =>
            document.kind === 'operation' && document.operationId === id,
        ) ?? [],
    )
    const pages = documents.filter(
      document =>
        document.kind === 'page' &&
        ['/docs', '/docs/uso'].includes(document.to),
    )
    return [...operations, ...pages].map(plain)
  }

  return { search, suggestions }
}
