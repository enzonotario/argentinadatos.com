export function periodoMensual(fila) {
  const crudo = String(fila?.periodo || '')
  const match = crudo.match(/^(\d{4})(\d{2})$/)
  if (match) return `${match[1]}-${match[2]}`

  const anio = Number(fila?.anio)
  const mes = Number(fila?.mes)
  if (Number.isInteger(anio) && mes >= 1 && mes <= 12) {
    return `${anio}-${String(mes).padStart(2, '0')}`
  }

  throw new Error(`Invalid monthly period: ${crudo}`)
}

export function valorPublicado(valor) {
  if (valor == null || valor === '') return null
  const numero = Number(valor)
  return Number.isFinite(numero) ? numero : null
}

export function fechaActualizado(fecha = new Date()) {
  return fecha.toISOString().slice(0, 10)
}

export function slugTexto(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export function idApertura(clasificador, codigo) {
  return `${slugTexto(clasificador)}-${slugTexto(codigo)}`
}
