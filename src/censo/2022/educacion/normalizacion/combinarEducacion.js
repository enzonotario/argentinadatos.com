import { CATEGORIA_NIVEL_IDS } from '@/censo/2022/educacion/catalogo.js'
import { categoriasVacias } from '@/censo/2022/educacion/parseo/parsearCuadroEducacion.js'
import { normalizarNombre } from '@/geo/normalizacion/nombres.js'

function sumaCategorias(categorias) {
  return Object.values(categorias).reduce((suma, valor) => suma + valor, 0)
}

export function combinarHojaEducacion(asistencia, nivel) {
  if (Math.abs(asistencia.asistio - nivel.total) > 1) {
    throw new Error(
      `Cuadro 3 total ${nivel.total} does not match Cuadro 1 attended ${asistencia.asistio}`,
    )
  }

  const categorias = categoriasVacias()
  categorias['nunca-asistio'] = asistencia.nunca
  categorias.asiste = asistencia.asiste
  for (const id of CATEGORIA_NIVEL_IDS) {
    categorias[id] = nivel.categorias[id] || 0
  }

  const total = sumaCategorias(categorias)
  if (Math.abs(total - asistencia.total) > 1) {
    throw new Error(
      `Combined categories sum to ${total}, expected 5+ population ${asistencia.total}`,
    )
  }

  return {
    titulo: nivel.titulo || asistencia.titulo,
    departamento: nivel.departamento || asistencia.departamento,
    total,
    categorias,
  }
}

function indexarDepartamentos(departamentos) {
  const porNombre = new Map()
  for (const departamento of departamentos) {
    porNombre.set(normalizarNombre(departamento.departamento), departamento)
  }
  return porNombre
}

export function combinarLibroEducacion(asistencia, nivel) {
  const jurisdiccion = combinarHojaEducacion(
    asistencia.jurisdiccion,
    nivel.jurisdiccion,
  )
  const asistenciaPorNombre = indexarDepartamentos(asistencia.departamentos)
  const departamentos = nivel.departamentos.map(hojaNivel => {
    const hojaAsistencia = asistenciaPorNombre.get(
      normalizarNombre(hojaNivel.departamento),
    )
    if (!hojaAsistencia) {
      throw new Error(
        `Cuadro 1 is missing department ${hojaNivel.departamento}`,
      )
    }
    return combinarHojaEducacion(hojaAsistencia, hojaNivel)
  })

  if (departamentos.length !== asistencia.departamentos.length) {
    throw new Error(
      `Cuadro 1 has ${asistencia.departamentos.length} departments, Cuadro 3 has ${nivel.departamentos.length}`,
    )
  }

  return { jurisdiccion, departamentos }
}
