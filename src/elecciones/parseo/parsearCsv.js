import { StringDecoder } from 'node:string_decoder'

export function parsearLineaCsv(linea) {
  if (!linea.includes('"')) return linea.split(',')

  if (linea.charCodeAt(0) === 34 && linea.charCodeAt(linea.length - 1) === 34) {
    const partes = linea.slice(1, -1).split('","')
    let simple = true
    for (const parte of partes) {
      if (parte.includes('"')) {
        simple = false
        break
      }
    }
    if (simple) return partes
  }

  const celdas = []
  let actual = ''
  let enComillas = false
  for (let i = 0; i < linea.length; i++) {
    const caracter = linea[i]
    if (enComillas) {
      if (caracter === '"') {
        if (linea[i + 1] === '"') {
          actual += '"'
          i++
        } else {
          enComillas = false
        }
      } else {
        actual += caracter
      }
    } else if (caracter === '"') {
      enComillas = true
    } else if (caracter === ',') {
      celdas.push(actual)
      actual = ''
    } else {
      actual += caracter
    }
  }
  if (enComillas) return null
  celdas.push(actual)
  return celdas
}

export function normalizarEncabezado(valor) {
  const limpio = valor
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .normalize('NFC')
  return limpio === 'año' ? 'anio' : limpio
}

// Streams a CSV and calls onFila(celdas, linea). Malformed lines arrive with
// celdas = null.
export async function recorrerCsv(flujo, { onEncabezado, onFila }) {
  const decodificador = new StringDecoder('utf8')
  let columnas = null
  let filas = 0

  const procesar = cruda => {
    const linea = cruda.endsWith('\r') ? cruda.slice(0, -1) : cruda
    if (!linea) return
    const celdas = parsearLineaCsv(linea)
    if (columnas === null) {
      if (!celdas) throw new Error('Malformed CSV header')
      columnas = celdas.length
      onEncabezado(celdas.map(normalizarEncabezado))
      return
    }
    filas++
    onFila(celdas && celdas.length === columnas ? celdas : null, linea)
  }

  let resto = ''
  for await (const bloque of flujo) {
    const texto = resto + decodificador.write(bloque)
    let inicio = 0
    let fin = texto.indexOf('\n', inicio)
    while (fin !== -1) {
      procesar(texto.slice(inicio, fin))
      inicio = fin + 1
      fin = texto.indexOf('\n', inicio)
    }
    resto = texto.slice(inicio)
  }
  resto += decodificador.end()
  if (resto) procesar(resto)
  if (columnas === null) throw new Error('Empty CSV')
  return filas
}

export function indicesColumnas(encabezados, requeridas, opcionales = []) {
  const indices = {}
  for (const nombre of requeridas) {
    const indice = encabezados.indexOf(nombre)
    if (indice < 0) throw new Error(`Missing CSV column ${nombre}`)
    indices[nombre] = indice
  }
  for (const nombre of opcionales) {
    indices[nombre] = encabezados.indexOf(nombre)
  }
  return indices
}
