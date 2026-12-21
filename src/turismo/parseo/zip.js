import { inflateRawSync } from 'node:zlib'

function u16(buffer, offset) {
  return buffer.readUInt16LE(offset)
}

function u32(buffer, offset) {
  return buffer.readUInt32LE(offset)
}

function buscarEocd(buffer) {
  const minimo = Math.max(0, buffer.length - 22 - 65535)
  for (let i = buffer.length - 22; i >= minimo; i--) {
    if (u32(buffer, i) === 0x06054b50) return i
  }
  throw new Error('ZIP end of central directory not found')
}

export function extraerZip(buffer) {
  const datos = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer)
  if (datos.length < 22 || datos[0] !== 0x50 || datos[1] !== 0x4b) {
    throw new Error('Buffer is not a ZIP archive')
  }

  const eocd = buscarEocd(datos)
  const entradas = u16(datos, eocd + 10)
  let offset = u32(datos, eocd + 16)
  const archivos = []

  for (let i = 0; i < entradas; i++) {
    if (u32(datos, offset) !== 0x02014b50) {
      throw new Error('Invalid ZIP central directory')
    }
    const metodo = u16(datos, offset + 10)
    const comprimido = u32(datos, offset + 20)
    const nombreLen = u16(datos, offset + 28)
    const extraLen = u16(datos, offset + 30)
    const comentarioLen = u16(datos, offset + 32)
    const local = u32(datos, offset + 42)
    const nombre = datos
      .slice(offset + 46, offset + 46 + nombreLen)
      .toString('utf8')
    offset += 46 + nombreLen + extraLen + comentarioLen

    if (nombre.endsWith('/')) continue
    if (u32(datos, local) !== 0x04034b50) {
      throw new Error(`Invalid ZIP local header for ${nombre}`)
    }
    const nombreLocal = u16(datos, local + 26)
    const extraLocal = u16(datos, local + 28)
    const inicio = local + 30 + nombreLocal + extraLocal
    const payload = datos.slice(inicio, inicio + comprimido)
    let contenido
    if (metodo === 0) contenido = payload
    else if (metodo === 8) contenido = inflateRawSync(payload)
    else throw new Error(`Unsupported ZIP method ${metodo} for ${nombre}`)
    archivos.push({ nombre, buffer: contenido })
  }

  return archivos
}
