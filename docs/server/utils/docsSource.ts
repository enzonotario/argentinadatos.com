import { readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import type {
  OpenApiSpec,
  OperationEntry,
} from '../../shared/openapi/sliceSpec'
import { documentedOperations } from '../../shared/documentedOperations'
import { indexOperations } from '../../shared/openapi/sliceSpec'

interface LoadedSpec {
  mtime: number
  spec: OpenApiSpec
  index: Map<string, OperationEntry>
}

const documented = new Set(documentedOperations.map(id => id.normalize('NFC')))

let cached: LoadedSpec | undefined

export function docsRootDir(): string {
  return String(useRuntimeConfig().docsRootDir || process.cwd())
}

export async function loadSpec(): Promise<LoadedSpec> {
  const path = join(docsRootDir(), 'public', 'openapi.json')
  const { mtimeMs } = await stat(path)
  if (!cached || cached.mtime !== mtimeMs) {
    const spec = JSON.parse(await readFile(path, 'utf8')) as OpenApiSpec
    const index = indexOperations(spec)
    for (const id of index.keys()) {
      if (!documented.has(id.normalize('NFC'))) index.delete(id)
    }
    cached = { mtime: mtimeMs, spec, index }
  }
  return cached
}
