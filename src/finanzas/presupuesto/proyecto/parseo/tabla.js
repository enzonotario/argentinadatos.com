import { readFile } from 'node:fs/promises'
import * as XLSX from 'xlsx'
import { parsearLineaCsv } from '@/finanzas/presupuesto/parseo/csv.js'

export function normalizarClave(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export function decodificarTexto(buffer) {
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer)
  if (
    buf.length >= 3 &&
    buf[0] === 0xef &&
    buf[1] === 0xbb &&
    buf[2] === 0xbf
  ) {
    return buf.slice(3).toString('utf8')
  }

  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buf)
  } catch {
    return buf.toString('latin1')
  }
}

export function parsearMontoPesos(valor) {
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

  // 2019 recursos publishes thousands with dots and no decimal comma: 253.642.455
  if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) {
    return Number.parseInt(s.replace(/\./g, ''), 10)
  }

  if (s.includes(',') && s.includes('.')) {
    s = s.replace(/\./g, '').replace(',', '.')
  } else if (s.includes(',')) {
    s = s.replace(',', '.')
  }

  const n = Number.parseFloat(s)
  return Number.isFinite(n) ? n : null
}

export function pesosProyectoAMillones(valor) {
  const n = parsearMontoPesos(valor)
  if (n === null) return null
  return Math.round((n / 1_000_000) * 10000) / 10000
}

function desenvolverCeldas(linea) {
  const celdas = parsearLineaCsv(linea)
  if (celdas.length === 1 && celdas[0].includes(',')) {
    return parsearLineaCsv(celdas[0])
  }
  return celdas
}

function filaPareceEncabezado(celdas) {
  const claves = (celdas || []).map(normalizarClave)
  return claves.some(
    clave =>
      clave === 'saf' ||
      ((clave.includes('codigo') || clave.startsWith('cod')) &&
        (clave.includes('jurisdiccion') ||
          clave.includes('inciso') ||
          clave.includes('finalidad'))),
  )
}

export function indiceEncabezado(filas) {
  const limite = Math.min(filas.length, 12)
  for (let i = 0; i < limite; i++) {
    if (filaPareceEncabezado(filas[i])) return i
  }
  return 0
}

export function filasAObjetos(filas) {
  if (!filas.length) return []
  const idx = indiceEncabezado(filas)
  const encabezados = (filas[idx] || []).map(celda =>
    String(celda ?? '').trim(),
  )
  const objetos = []

  for (const fila of filas.slice(idx + 1)) {
    if (!fila || fila.every(celda => celda === null || celda === '')) continue
    const objeto = {}
    encabezados.forEach((clave, i) => {
      if (!clave) return
      const valor = fila[i]
      objeto[clave] = valor === null || valor === undefined ? '' : valor
    })
    objetos.push(objeto)
  }

  return objetos
}

export function buscarCampo(fila, predicado) {
  for (const [clave, valor] of Object.entries(fila || {})) {
    if (predicado(normalizarClave(clave), clave, valor)) return valor
  }
  return undefined
}

export function campoJurisdiccionId(fila) {
  return buscarCampo(
    fila,
    clave =>
      (clave.includes('codigo') || clave.startsWith('cod')) &&
      clave.includes('jurisdiccion') &&
      !clave.includes('sub'),
  )
}

export function campoJurisdiccionNombre(fila) {
  return buscarCampo(
    fila,
    clave =>
      (clave.includes('descripcion') || clave.startsWith('desc')) &&
      clave.includes('jurisdiccion') &&
      !clave.includes('sub'),
  )
}

export function campoFinalidadFuncionId(fila) {
  return buscarCampo(
    fila,
    clave =>
      clave.includes('finalidad') &&
      clave.includes('funcion') &&
      clave.includes('codigo'),
  )
}

export function campoFinalidadFuncionNombre(fila) {
  return buscarCampo(
    fila,
    clave =>
      clave.includes('finalidad') &&
      clave.includes('funcion') &&
      (clave.includes('descripcion') || clave.startsWith('desc')),
  )
}

export function campoIncisoId(fila) {
  return buscarCampo(
    fila,
    clave =>
      clave.includes('inciso') &&
      (clave.includes('codigo') || clave.startsWith('cod')) &&
      !clave.includes('principal'),
  )
}

export function campoIncisoNombre(fila) {
  return buscarCampo(
    fila,
    clave =>
      clave.includes('inciso') &&
      (clave.includes('descripcion') || clave.startsWith('desc')),
  )
}

export function campoTipoRecursoId(fila) {
  return buscarCampo(
    fila,
    clave =>
      clave.includes('tipo') &&
      (clave.includes('codigo') || clave.startsWith('cod')) &&
      !clave.includes('clase') &&
      !clave.includes('concepto'),
  )
}

export function campoTipoRecursoNombre(fila) {
  return buscarCampo(
    fila,
    clave =>
      clave.includes('tipo') &&
      (clave.includes('descripcion') || clave.startsWith('desc')) &&
      !clave.includes('clase') &&
      !clave.includes('concepto'),
  )
}

export function campoCodigoPorNombre(fila, token, { excluirSub = false } = {}) {
  return buscarCampo(fila, clave => {
    if (!clave.includes(token)) return false
    if (excluirSub && clave.includes('sub')) return false
    return clave.includes('codigo') || clave.startsWith('cod')
  })
}

export function campoNombrePorToken(fila, token, { excluirSub = false } = {}) {
  return buscarCampo(fila, clave => {
    if (!clave.includes(token)) return false
    if (excluirSub && clave.includes('sub')) return false
    return clave.includes('descripcion') || clave.startsWith('desc')
  })
}

export function campoMonto(fila) {
  const entradas = Object.entries(fila || {})
  for (let i = entradas.length - 1; i >= 0; i--) {
    const [clave, valor] = entradas[i]
    const n = normalizarClave(clave)
    if (
      n.includes('credito') ||
      n.includes('recurso') ||
      n.includes('pesos') ||
      n.startsWith('rec')
    ) {
      return valor
    }
  }
  return entradas.at(-1)?.[1]
}

export function parsearCsvProyecto(texto) {
  const lineas = String(texto || '')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter(linea => linea.trim())

  if (!lineas.length) {
    throw new Error('budget bill CSV is empty')
  }

  const filas = lineas.map(linea =>
    desenvolverCeldas(linea.replace(/^\uFEFF/, '')),
  )
  return filasAObjetos(filas)
}

export function parsearXlsxProyecto(buffer, nombreHoja) {
  const libro = XLSX.read(buffer, { type: 'buffer', raw: true })
  const hojaNombre = nombreHoja || libro.SheetNames[0]
  const hoja = libro.Sheets[hojaNombre]
  if (!hoja) {
    throw new Error(`budget bill sheet ${hojaNombre} is missing`)
  }
  const filas = XLSX.utils.sheet_to_json(hoja, {
    header: 1,
    raw: true,
    defval: null,
  })
  return filasAObjetos(filas)
}

export async function leerTablaProyecto(rutaArchivo, nombreHoja) {
  const buffer = await readFile(rutaArchivo)
  const lower = String(rutaArchivo).toLowerCase()
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    return parsearXlsxProyecto(buffer, nombreHoja)
  }
  return parsearCsvProyecto(decodificarTexto(buffer))
}

export function leerHojaCruda(buffer, nombreHoja) {
  const libro = XLSX.read(buffer, { type: 'buffer', raw: true })
  const hoja = libro.Sheets[nombreHoja]
  if (!hoja) {
    throw new Error(`budget bill sheet ${nombreHoja} is missing`)
  }
  return XLSX.utils.sheet_to_json(hoja, {
    header: 1,
    raw: true,
    defval: null,
  })
}
