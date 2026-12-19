import { createWriteStream } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createInflateRaw } from 'node:zlib'
import { pipeline } from 'node:stream/promises'
import { Readable } from 'node:stream'

const SIG_EOCD = 0x06054b50
const SIG_CENTRAL = 0x02014b50
const SIG_LOCAL = 0x04034b50

function findEocd(buffer) {
  const min = Math.max(0, buffer.length - 22 - 65535)
  for (let i = buffer.length - 22; i >= min; i--) {
    if (buffer.readUInt32LE(i) === SIG_EOCD) return i
  }
  throw new Error('ZIP end of central directory not found')
}

function leerEntradas(buffer) {
  const eocd = findEocd(buffer)
  const entradas = buffer.readUInt16LE(eocd + 10)
  let offset = buffer.readUInt32LE(eocd + 16)
  const lista = []

  for (let i = 0; i < entradas; i++) {
    if (buffer.readUInt32LE(offset) !== SIG_CENTRAL) {
      throw new Error('Invalid ZIP central directory entry')
    }
    const metodo = buffer.readUInt16LE(offset + 10)
    const comprimido = buffer.readUInt32LE(offset + 20)
    const nombreLen = buffer.readUInt16LE(offset + 28)
    const extraLen = buffer.readUInt16LE(offset + 30)
    const comentarioLen = buffer.readUInt16LE(offset + 32)
    const localOffset = buffer.readUInt32LE(offset + 42)
    const nombre = buffer
      .slice(offset + 46, offset + 46 + nombreLen)
      .toString('utf8')
    lista.push({ nombre, metodo, comprimido, localOffset })
    offset += 46 + nombreLen + extraLen + comentarioLen
  }

  return lista
}

function rangoComprimido(buffer, entrada) {
  const offset = entrada.localOffset
  if (buffer.readUInt32LE(offset) !== SIG_LOCAL) {
    throw new Error(`Invalid ZIP local header for ${entrada.nombre}`)
  }
  const nombreLen = buffer.readUInt16LE(offset + 26)
  const extraLen = buffer.readUInt16LE(offset + 28)
  const inicio = offset + 30 + nombreLen + extraLen
  return buffer.subarray(inicio, inicio + entrada.comprimido)
}

export async function extraerCsvDeZip(rutaZip, destinoCsv) {
  const buffer = await readFile(rutaZip)
  const entradas = leerEntradas(buffer)
  const csv =
    entradas.find(entrada => entrada.nombre.toLowerCase().endsWith('.csv')) ||
    entradas[0]

  if (!csv) throw new Error(`ZIP ${rutaZip} has no files`)

  const comprimido = rangoComprimido(buffer, csv)
  if (csv.metodo === 0) {
    await pipeline(Readable.from(comprimido), createWriteStream(destinoCsv))
  } else if (csv.metodo === 8) {
    await pipeline(
      Readable.from(comprimido),
      createInflateRaw(),
      createWriteStream(destinoCsv),
    )
  } else {
    throw new Error(`Unsupported ZIP compression ${csv.metodo}`)
  }

  return { destino: destinoCsv, nombre: csv.nombre }
}
