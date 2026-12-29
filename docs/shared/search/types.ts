/** [name, description] */
export type SearchField = [string] | [string, string]

/** [name, description, enum values] */
export type SearchParameter =
  [string] | [string, string] | [string, string, string[]]

export interface OperationDocument {
  kind: 'operation'
  to: string
  title: string
  sidebar?: string
  method: string
  path: string
  operationId: string
  group: string
  tags: string[]
  description?: string
  params?: SearchParameter[]
  fields?: SearchField[]
  sources?: string[]
}

export interface PageDocument {
  kind: 'page'
  to: string
  title: string
  /** Page that contains the section. */
  group: string
  content?: string
}

export type SearchDocument = OperationDocument | PageDocument

export interface SearchIndex {
  version: 1
  documents: SearchDocument[]
}

/** Minimal shape of a parsed Markdown tree, such as the one MDC renders. */
export interface ContentNode {
  type: string
  tag?: string
  value?: string
  props?: Record<string, any>
  children?: ContentNode[]
}

export interface SearchContentPage {
  slug: string
  title: string
  description?: string
  body: ContentNode
}
