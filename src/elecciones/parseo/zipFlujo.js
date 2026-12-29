import { createReadStream } from 'node:fs'
import { open } from 'node:fs/promises'
import { pipeline } from 'node:stream'
import { createInflateRaw } from 'node:zlib'

const FIRMA_FIN = 0x06054b50
const FIRMA_CENTRAL = 0x02014b50
const FIRMA_LOCAL = 0x04034b50

async function leer(archivo, posicion, largo) {
  const buffer = Buffer.alloc(largo)
  const { bytesRead } = await archivo.read(buffer, 0, largo, posicion)
  if (bytesRead !== largo) throw new Error('Unexpected end of ZIP file')
  return buffer
}

// Reads only the central directory, so entries can be streamed afterwards.
export async function listarEntradasZip(ruta) {
  const archivo = await open(ruta, 'r')
  try {
    const { size } = await archivo.stat()
    const largoCola = Math.min(size, 65557)
    const cola = await leer(archivo, size - largoCola, largoCola)
    let fin = -1
    for (let i = cola.length - 22; i >= 0; i--) {
      if (cola.readUInt32LE(i) === FIRMA_FIN) {
        fin = i
        break
      }
    }
    if (fin < 0) throw new Error(`Not a ZIP file: ${ruta}`)

    const total = cola.readUInt16LE(fin + 10)
    const largoDirectorio = cola.readUInt32LE(fin + 12)
    const inicioDirectorio = cola.readUInt32LE(fin + 16)
    if (inicioDirectorio === 0xffffffff || total === 0xffff) {
      throw new Error('ZIP64 archives are not supported')
    }

    const directorio = await leer(archivo, inicioDirectorio, largoDirectorio)
    const entradas = []
    let cursor = 0
    for (let i = 0; i < total; i++) {
      if (directorio.readUInt32LE(cursor) !== FIRMA_CENTRAL) {
        throw new Error('Corrupt ZIP central directory')
      }
      const largoNombre = directorio.readUInt16LE(cursor + 28)
      const largoExtra = directorio.readUInt16LE(cursor + 30)
      const largoComentario = directorio.readUInt16LE(cursor + 32)
      const nombre = directorio.toString(
        'utf8',
        cursor + 46,
        cursor + 46 + largoNombre,
      )
      const local = directorio.readUInt32LE(cursor + 42)
      const cabecera = await leer(archivo, local, 30)
      if (cabecera.readUInt32LE(0) !== FIRMA_LOCAL) {
        throw new Error(`Corrupt ZIP entry ${nombre}`)
      }
      entradas.push({
        ruta,
        nombre,
        metodo: directorio.readUInt16LE(cursor + 10),
        comprimido: directorio.readUInt32LE(cursor + 20),
        descomprimido: directorio.readUInt32LE(cursor + 24),
        inicio:
          local + 30 + cabecera.readUInt16LE(26) + cabecera.readUInt16LE(28),
      })
      cursor += 46 + largoNombre + largoExtra + largoComentario
    }
    return entradas
  } finally {
    await archivo.close()
  }
}

export function abrirEntradaZip(entrada) {
  if (entrada.comprimido === 0) {
    throw new Error(`Empty ZIP entry ${entrada.nombre}`)
  }
  const flujo = createReadStream(entrada.ruta, {
    start: entrada.inicio,
    end: entrada.inicio + entrada.comprimido - 1,
    highWaterMark: 1 << 20,
  })
  if (entrada.metodo === 0) return flujo
  if (entrada.metodo !== 8) {
    flujo.destroy()
    throw new Error(`Unsupported ZIP compression method ${entrada.metodo}`)
  }
  const inflado = createInflateRaw({ chunkSize: 1 << 20 })
  pipeline(flujo, inflado, () => {})
  return inflado
}
