import {
  sliceIntroSpec,
  sliceOperationSpec,
} from '../../../shared/openapi/sliceSpec'
import { decodePath, normalizeLinksDeep } from '../../../shared/site'

export default defineEventHandler(async event => {
  const path = decodePath(getRouterParam(event, 'path') ?? '')
  if (!path.endsWith('.json')) throw notFound()
  const segments = path.slice(0, -'.json'.length).split('/')

  if (segments.length === 1 && segments[0] === 'intro') {
    const { spec } = await loadSpec()
    return normalizeLinksDeep(sliceIntroSpec(spec))
  }

  if (segments.length === 1 && segments[0] === 'search')
    return loadSearchIndex()

  const [kind, id] = segments
  if (segments.length === 2 && id) {
    if (kind === 'operations') {
      const { spec, index } = await loadSpec()
      const slice = sliceOperationSpec(spec, id, index)
      if (slice) return normalizeLinksDeep(slice)
    }
    if (kind === 'content') {
      const page = await loadContent(id)
      if (page) return page
    }
  }

  throw notFound()
})

function notFound() {
  return createError({ statusCode: 404, statusMessage: 'Not Found' })
}
