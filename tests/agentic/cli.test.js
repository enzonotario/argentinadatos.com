import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const bin = join(process.cwd(), 'packages/argentinadatos-cli/bin/argentinadatos.js')

describe('argentinadatos CLI', () => {
  it('--help imprime uso', () => {
    const res = spawnSync(process.execPath, [bin, '--help'], { encoding: 'utf8' })
    expect(res.status).toBe(0)
    expect(res.stdout).toContain('argentinadatos')
    expect(res.stdout).toContain('get')
  })

  it('get estado responde JSON', () => {
    const res = spawnSync(
      process.execPath,
      [bin, 'get', '/v1/estado'],
      { encoding: 'utf8', timeout: 30_000, maxBuffer: 2 * 1024 * 1024 },
    )
    expect(res.status, res.stderr).toBe(0)
    const data = JSON.parse(res.stdout)
    expect(data).toBeTypeOf('object')
  })
})
