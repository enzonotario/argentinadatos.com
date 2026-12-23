import {
  decodificarSmn,
  fechaDesdeTextoEspanol,
  normalizarTexto,
  parsearNumero,
} from '@/clima/smn/normalizacion/texto.js'

/**
 * Join continuation lines. SMN prefixes most records with a space; a wrap is a
 * line that does not yet contain the ten semicolon-separated fields.
 * @param {string} texto
 * @returns {string[]}
 */
export function unirLineasEstadoTiempo(texto) {
  const crudas = String(texto || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')

  const unidas = []
  let pendiente = ''

  for (const cruda of crudas) {
    const linea = cruda.replace(/^\s+/, '')
    if (!linea) continue
    pendiente = pendiente ? `${pendiente}${linea}` : linea
    const campos = pendiente.split(';')
    if (campos.length >= 10) {
      unidas.push(pendiente)
      pendiente = ''
    }
  }

  if (pendiente) unidas.push(pendiente)
  return unidas
}

/**
 * @param {string} viento
 * @returns {{ vientoDireccion: string|null, vientoVelocidad: number|null }}
 */
export function parsearViento(viento) {
  const texto = normalizarTexto(viento)
  if (!texto) return { vientoDireccion: null, vientoVelocidad: null }
  if (/^calma$/i.test(texto)) {
    return { vientoDireccion: 'Calma', vientoVelocidad: 0 }
  }
  const match = texto.match(/^(.*\S)\s+(-?\d+(?:[.,]\d+)?)$/)
  if (!match) {
    return { vientoDireccion: texto, vientoVelocidad: null }
  }
  return {
    vientoDireccion: match[1],
    vientoVelocidad: parsearNumero(match[2]),
  }
}

/**
 * Parse one current-weather record.
 * @param {string} linea
 */
export function parsearLineaEstadoTiempo(linea) {
  const limpia = normalizarTexto(String(linea || '').replace(/\/\s*$/, ''))
  const campos = limpia.split(';').map(campo => campo.trim())
  if (campos.length < 10) return null

  const [
    estacion,
    fechaTxt,
    hora,
    estadoCielo,
    visibilidadTxt,
    temperaturaTxt,
    sensacionTxt,
    humedadTxt,
    vientoTxt,
    presionTxt,
  ] = campos

  if (!estacion) return null

  const fecha = fechaDesdeTextoEspanol(fechaTxt)
  const visibilidadKm = parsearNumero(visibilidadTxt)
  const temperatura = parsearNumero(temperaturaTxt)
  const sensacionTermica = /no se calcula/i.test(sensacionTxt)
    ? null
    : parsearNumero(sensacionTxt)
  const humedad = parsearNumero(humedadTxt)
  const { vientoDireccion, vientoVelocidad } = parsearViento(vientoTxt)
  const presion = parsearNumero(presionTxt)

  return {
    estacion,
    fecha,
    hora: /^\d{1,2}:\d{2}$/.test(hora) ? hora.padStart(5, '0') : hora || null,
    estadoCielo: estadoCielo || null,
    visibilidadKm,
    temperatura,
    sensacionTermica,
    humedad,
    vientoDireccion,
    vientoVelocidad,
    presion,
  }
}

/**
 * @param {Buffer|string} entrada latin1 or already decoded text
 */
export function parsearEstadoTiempo(entrada) {
  const texto = decodificarSmn(entrada)
  const filas = []
  for (const linea of unirLineasEstadoTiempo(texto)) {
    const fila = parsearLineaEstadoTiempo(linea)
    if (fila) filas.push(fila)
  }
  return filas
}
