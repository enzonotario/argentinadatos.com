export function tasa(valor) {
  if (valor == null || valor === '') return null
  const numero = Number(valor)
  return Number.isFinite(numero) ? numero : null
}

export function periodoPobreza(fila) {
  const anio = Number(fila.anio)
  const semestre = Number(fila.semestre)
  if (Number.isInteger(anio) && (semestre === 1 || semestre === 2)) {
    return `${anio}-S${semestre}`
  }

  const crudo = String(fila.periodo || '')
  const match = crudo.match(/^(\d{4})([12])S$/i)
  if (match) return `${match[1]}-S${match[2]}`

  throw new Error(`Invalid poverty period: ${crudo}`)
}

export function periodoMercado(fila) {
  const anio = Number(fila.anio)
  const trimestre = Number(fila.trimestre)
  if (Number.isInteger(anio) && trimestre >= 1 && trimestre <= 4) {
    return `${anio}-T${trimestre}`
  }

  const crudo = String(fila.periodo || '')
  const match = crudo.match(/^(\d{4})([1-4])T$/i)
  if (match) return `${match[1]}-T${match[2]}`

  throw new Error(`Invalid labor period: ${crudo}`)
}

export function clavePeriodoPobreza(fila) {
  return Number(fila.anio) * 10 + Number(fila.semestre)
}

export function clavePeriodoMercado(fila) {
  return Number(fila.anio) * 10 + Number(fila.trimestre)
}

export function fechaActualizado(fecha = new Date()) {
  return fecha.toISOString().slice(0, 10)
}
