import { normalizarNombre } from '@/geo/normalizacion/nombres.js'

export function esGrupoQuinquenal25Mas(etiqueta) {
  const clave = normalizarNombre(etiqueta)
  if (clave === '90 y mas') return true

  const match = clave.match(/^(\d+) (\d+)$/)
  if (!match) return false

  const inicio = Number(match[1])
  const fin = Number(match[2])
  return inicio >= 25 && fin === inicio + 4
}

export function filasAmbosSexos(filas) {
  const indiceTotal = filas.findIndex(
    item => normalizarNombre(item?.[0]) === 'total',
  )
  if (indiceTotal < 0) {
    throw new Error('Education table is missing the Total row')
  }

  const ambosSexos = []
  for (let i = indiceTotal + 1; i < filas.length; i++) {
    const sexo = normalizarNombre(filas[i]?.[0])
    if (sexo.startsWith('mujer') || sexo.startsWith('varon')) break
    ambosSexos.push(filas[i])
  }
  return ambosSexos
}

export function filaCeroACuatro(filas) {
  const fila = filasAmbosSexos(filas).find(
    item => normalizarNombre(item?.[1]) === '0 4',
  )
  if (!fila) throw new Error('Education table is missing the 0-4 age group')
  return fila
}

export function filasGrupo25Mas(filas) {
  const grupos = filasAmbosSexos(filas).filter(fila =>
    esGrupoQuinquenal25Mas(fila?.[1]),
  )
  if (!grupos.length) {
    throw new Error('Education table is missing 25+ age groups')
  }
  return grupos
}
