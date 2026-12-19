import { createReadStream } from 'node:fs'
import { createInterface } from 'node:readline'

export function parsearLineaCsv(linea, delimitador = ',') {
  const celdas = []
  let actual = ''
  let enComillas = false
  const texto = String(linea ?? '')

  for (let i = 0; i < texto.length; i++) {
    const ch = texto[i]
    if (enComillas) {
      if (ch === '"') {
        if (texto[i + 1] === '"') {
          actual += '"'
          i++
        } else {
          enComillas = false
        }
      } else {
        actual += ch
      }
      continue
    }

    if (ch === '"') {
      enComillas = true
      continue
    }

    if (ch === delimitador) {
      celdas.push(actual)
      actual = ''
      continue
    }

    actual += ch
  }

  celdas.push(actual)
  return celdas
}

export function parsearNumero(valor) {
  if (valor === null || valor === undefined || valor === '') return null
  if (typeof valor === 'number' && Number.isFinite(valor)) {
    return Math.round(valor * 10000) / 10000
  }

  let s = String(valor).trim().replace(/\s/g, '').replace(/^"|"$/g, '')
  if (
    !s ||
    s === '-' ||
    s.toLowerCase() === 'n/d' ||
    s.toLowerCase() === 'nd'
  ) {
    return null
  }

  if (s.includes(',') && s.includes('.')) {
    s = s.replace(/\./g, '').replace(',', '.')
  } else if (s.includes(',')) {
    s = s.replace(',', '.')
  }

  const n = Number.parseFloat(s)
  return Number.isFinite(n) ? Math.round(n * 10000) / 10000 : null
}

export function parsearNumeroCrudo(valor) {
  if (valor === null || valor === undefined || valor === '') return null
  if (typeof valor === 'number' && Number.isFinite(valor)) return valor

  let s = String(valor).trim().replace(/\s/g, '').replace(/^"|"$/g, '')
  if (
    !s ||
    s === '-' ||
    s.toLowerCase() === 'n/d' ||
    s.toLowerCase() === 'nd'
  ) {
    return null
  }

  if (s.includes(',') && s.includes('.')) {
    s = s.replace(/\./g, '').replace(',', '.')
  } else if (s.includes(',')) {
    s = s.replace(',', '.')
  }

  const n = Number.parseFloat(s)
  return Number.isFinite(n) ? n : null
}

export function pesosAMillones(valor) {
  const n = parsearNumero(valor)
  if (n === null) return null
  return Math.round((n / 1_000_000) * 10000) / 10000
}

export function redondear(valor, decimales = 4) {
  if (valor === null || valor === undefined || !Number.isFinite(valor)) {
    return null
  }
  const factor = 10 ** decimales
  return Math.round(valor * factor) / factor
}

export function filaAObjeto(encabezados, celdas) {
  return Object.fromEntries(
    encabezados.map((clave, i) => [clave, (celdas[i] ?? '').trim()]),
  )
}

export async function* leerFilasCsv(rutaArchivo) {
  const stream = createReadStream(rutaArchivo, { encoding: 'utf8' })
  const lector = createInterface({ input: stream, crlfDelay: Infinity })
  let encabezados = null

  for await (const linea of lector) {
    const limpia = linea.replace(/^\uFEFF/, '')
    if (!limpia.trim()) continue

    const celdas = parsearLineaCsv(limpia)
    if (!encabezados) {
      encabezados = celdas.map(celda => celda.trim().replace(/^\uFEFF/, ''))
      continue
    }

    yield filaAObjeto(encabezados, celdas)
  }
}

const MESES = {
  enero: '01',
  febrero: '02',
  marzo: '03',
  abril: '04',
  mayo: '05',
  junio: '06',
  julio: '07',
  agosto: '08',
  septiembre: '09',
  setiembre: '09',
  octubre: '10',
  noviembre: '11',
  diciembre: '12',
}

export function parsearFechaActualizacion(texto) {
  const match = String(texto || '').match(
    /(\d{1,2})\s+([A-Za-záéíóúñ]+)\s+(\d{4})/i,
  )
  if (!match) return null

  const dia = match[1].padStart(2, '0')
  const mes =
    MESES[match[2].normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()]
  const anio = match[3]
  if (!mes) return null
  return `${anio}-${mes}-${dia}`
}
