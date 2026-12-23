import {
  decodificarSmn,
  fechaDesdeDdmmyyyy,
  parsearNumero,
} from '@/clima/smn/normalizacion/texto.js'

/**
 * Parse SMN daily max/min temperature records (regtemp or observaciones).
 * Fixed-width: fecha 0-8, tmax 9-14, tmin 15-20, name from 21.
 * Blank tmax/tmin stay null.
 * @param {Buffer|string} entrada
 */
export function parsearRegtemp(entrada) {
  const texto = decodificarSmn(entrada)
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
  const filas = []

  for (const cruda of texto.split('\n')) {
    const linea = cruda.replace(/^\s+/, '')
    if (!linea) continue
    if (/^FECHA\b/i.test(linea) || /^-+/.test(linea)) continue

    const fecha = fechaDesdeDdmmyyyy(linea.slice(0, 8))
    if (!fecha) continue
    const estacion = linea.slice(21).trim()
    if (!estacion) continue

    filas.push({
      fecha,
      estacion,
      temperaturaMaxima: parsearNumero(linea.slice(9, 14)),
      temperaturaMinima: parsearNumero(linea.slice(15, 20)),
    })
  }

  return filas
}
