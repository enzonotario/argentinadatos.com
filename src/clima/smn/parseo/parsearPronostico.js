import {
  decodificarSmn,
  fechaDesdePronostico,
  parsearNumero,
} from '@/clima/smn/normalizacion/texto.js'

const FILA =
  /^\s*(\d{1,2}\/[A-Z]{3}\/\d{4})\s+(\d{2})Hs\.\s+(-?\d+(?:[.,]\d+)?)\s+(\d+)\s+\|\s+(\d+)\s+(-?\d+(?:[.,]\d+)?)\s*$/i

function esEncabezado(recorte) {
  return (
    /^\*+$/.test(recorte) ||
    /^=+$/.test(recorte) ||
    /^Producto basado/i.test(recorte) ||
    /^por lo tanto/i.test(recorte) ||
    /FECHA/i.test(recorte) ||
    /DIR\s*\|\s*KM\/H/i.test(recorte)
  )
}

/**
 * Parse SMN 5-day numeric forecast text (UTF-8, one block per station).
 * @param {Buffer|string} entrada
 * @returns {Array<{ estacion: string, pronostico: object[] }>}
 */
export function parsearPronostico(entrada) {
  const texto = decodificarSmn(entrada)
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
  const estaciones = []
  let actual = null

  for (const cruda of texto.split('\n')) {
    const recorte = cruda.trim()
    if (!recorte || esEncabezado(recorte)) continue

    const fila = recorte.match(FILA)
    if (fila) {
      if (!actual) continue
      actual.pronostico.push({
        fecha: fechaDesdePronostico(fila[1]),
        hora: `${fila[2]}:00`,
        temperatura: parsearNumero(fila[3]),
        vientoDireccion: parsearNumero(fila[4]),
        vientoVelocidad: parsearNumero(fila[5]),
        precipitacion: parsearNumero(fila[6]),
      })
      continue
    }

    actual = { estacion: recorte, pronostico: [] }
    estaciones.push(actual)
  }

  return estaciones.filter(item => item.pronostico.length)
}
