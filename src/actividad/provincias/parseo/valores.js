export function textoCelda(valor) {
  return String(valor ?? '')
    .replace(/\u00a0/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/\s+/g, ' ')
    .trim()
}

export function numeroCelda(valor) {
  if (valor == null || valor === '') return null
  if (typeof valor === 'number' && Number.isFinite(valor)) return valor
  const texto = textoCelda(valor).replace(/\s/g, '').replace(',', '.')
  if (!texto || texto === '-') return texto === '-' ? 0 : null
  const numero = Number.parseFloat(texto)
  return Number.isFinite(numero) ? numero : null
}

export function anioCelda(valor) {
  if (typeof valor === 'number' && Number.isFinite(valor)) {
    const anio = Math.round(valor)
    if (Math.abs(valor - anio) < 1e-6 && anio >= 1990 && anio <= 2100) {
      return anio
    }
    return null
  }
  const match = textoCelda(valor).match(/^(\d{4})$/)
  return match ? Number(match[1]) : null
}

export function estadoDesdeNota(nota) {
  const clave = textoCelda(nota).toLowerCase()
  if (!clave || clave === '-') return null
  if (clave.includes('preliminar')) return 'preliminar'
  if (clave.includes('provisor')) return 'provisorio'
  return null
}

export function redondear(valor, decimales = 6) {
  if (valor == null || !Number.isFinite(valor)) return null
  const factor = 10 ** decimales
  return Math.round((valor + Number.EPSILON) * factor) / factor
}

export function actualizacionDesdePortada(filas) {
  for (const fila of filas || []) {
    for (const celda of fila || []) {
      const texto = textoCelda(celda)
      if (!texto) continue
      const conDosPuntos = texto.match(/:\s*(Actualizaci[oó]n.+)$/i)
      if (conDosPuntos) return conDosPuntos[1].trim()
      const suelta = texto.match(/^(Actualizaci[oó]n\s+.+)$/i)
      if (suelta) return suelta[1].trim()
    }
  }
  return null
}
