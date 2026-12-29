// Checks that the 2023 governor election fixtures still match the source PDFs.
// Usage: node scripts/verificar-provinciales-2023.mjs <dir>
// where <dir> holds <slug>.pdf files named after the fixtures.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const directorio = process.argv[2]
if (!directorio) {
  console.error('Usage: node scripts/verificar-provinciales-2023.mjs <dir>')
  process.exit(1)
}

const fixtures = 'tests/elecciones/fixtures/provinciales2023'
const plano = texto => texto.replace(/\s+/g, ' ').trim()

let fallas = 0
for (const archivo of fs.readdirSync(directorio)) {
  if (!archivo.endsWith('.pdf')) continue
  const slug = archivo.slice(0, -4)
  const fixture = path.join(fixtures, `${slug}.txt`)
  if (!fs.existsSync(fixture)) continue
  const texto = plano(
    execFileSync(
      'pdftotext',
      ['-layout', path.join(directorio, archivo), '-'],
      { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
    ),
  )
  const partes = plano(fs.readFileSync(fixture, 'utf8')).split('[documento]')
  const ok = partes.every(parte => texto.includes(parte.trim()))
  if (!ok) fallas++
  console.log(`${ok ? 'ok' : 'MISMATCH'} ${slug}`)
}
process.exit(fallas ? 1 : 0)
