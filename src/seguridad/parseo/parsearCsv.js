export function parsearLineaCsv(linea, separador = ';') {
  const celdas = []
  let actual = ''
  let enComillas = false

  for (let i = 0; i < linea.length; i++) {
    const char = linea[i]

    if (enComillas) {
      if (char === '"') {
        if (linea[i + 1] === '"') {
          actual += '"'
          i++
        } else {
          enComillas = false
        }
      } else {
        actual += char
      }
      continue
    }

    if (char === '"') {
      enComillas = true
    } else if (char === separador) {
      celdas.push(actual)
      actual = ''
    } else {
      actual += char
    }
  }

  celdas.push(actual)
  return celdas
}

export function parsearEntero(valor) {
  if (valor == null) return 0
  const limpio = String(valor).trim()
  if (!limpio || limpio.toUpperCase() === 'NA') return 0
  const n = Number.parseInt(limpio, 10)
  return Number.isFinite(n) ? n : 0
}

export function filaAObjeto(encabezados, celdas) {
  const fila = {}
  for (let i = 0; i < encabezados.length; i++) {
    fila[encabezados[i]] = celdas[i] ?? ''
  }
  return fila
}
