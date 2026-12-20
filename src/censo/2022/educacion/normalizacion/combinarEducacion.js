import { categoriasVacias } from '@/censo/2022/educacion/parseo/parsearCuadroEducacion.js'
import { normalizarNombre } from '@/geo/normalizacion/nombres.js'

function sumaCategorias(categorias) {
  return Object.values(categorias).reduce((suma, valor) => suma + valor, 0)
}

export function homologarCategoriasNivel(categoriasNivel) {
  const categorias = categoriasVacias()
  categorias['sin-instruccion'] = categoriasNivel['sin-instruccion'] || 0
  categorias['primario-incompleto'] =
    (categoriasNivel['primario-incompleto'] || 0) +
    (categoriasNivel['egb-incompleto'] || 0)
  categorias['primario-completo'] =
    (categoriasNivel['primario-completo'] || 0) +
    (categoriasNivel['egb-completo'] || 0)
  categorias['secundario-incompleto'] =
    (categoriasNivel['secundario-incompleto'] || 0) +
    (categoriasNivel['polimodal-incompleto'] || 0)
  categorias['secundario-completo'] =
    (categoriasNivel['secundario-completo'] || 0) +
    (categoriasNivel['polimodal-completo'] || 0)
  categorias['terciario-incompleto'] =
    categoriasNivel['terciario-incompleto'] || 0
  categorias['terciario-completo'] = categoriasNivel['terciario-completo'] || 0
  categorias['universitario-incompleto'] =
    categoriasNivel['universitario-incompleto'] || 0
  categorias['universitario-completo'] =
    categoriasNivel['universitario-completo'] || 0
  categorias['posgrado-incompleto'] =
    categoriasNivel['posgrado-incompleto'] || 0
  categorias['posgrado-completo'] = categoriasNivel['posgrado-completo'] || 0
  categorias['sin-dato'] = categoriasNivel['sin-dato'] || 0
  return categorias
}

export function asignarNivelActual(niveles) {
  return {
    'sin-instruccion': niveles.inicial || 0,
    'primario-incompleto': niveles.primario || 0,
    'secundario-incompleto': niveles.secundario || 0,
    'terciario-incompleto': niveles.terciario || 0,
    'universitario-incompleto': niveles.universitario || 0,
    'posgrado-incompleto': niveles.posgrado || 0,
  }
}

function sumarAsignacion(destino, origen) {
  for (const [id, valor] of Object.entries(origen)) {
    destino[id] += valor
  }
}

export function combinarHojaEducacion(asistencia, nivelActual, nivel) {
  if (Math.abs(asistencia.asistio - nivel.total) > 1) {
    throw new Error(
      `Cuadro 3 total ${nivel.total} does not match Cuadro 1 attended ${asistencia.asistio}`,
    )
  }
  if (Math.abs(asistencia.asiste - nivelActual.asiste) > 1) {
    throw new Error(
      `Cuadro 2 attending ${nivelActual.asiste} does not match Cuadro 1 attending ${asistencia.asiste}`,
    )
  }

  const categorias = homologarCategoriasNivel(nivel.categorias)
  categorias['sin-instruccion'] += asistencia.nunca
  sumarAsignacion(categorias, asignarNivelActual(nivelActual.niveles))

  const total = sumaCategorias(categorias)
  if (Math.abs(total - asistencia.total) > 1) {
    throw new Error(
      `Combined categories sum to ${total}, expected population ${asistencia.total}`,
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

function hojaParaBase(hoja, base) {
  if (base === '25-mas') {
    return {
      ...hoja,
      ...hoja.veinticincoMas,
    }
  }
  return hoja
}

export function combinarLibroEducacion(
  asistencia,
  nivelActual,
  nivel,
  base = '5-mas',
) {
  const jurisdiccion = combinarHojaEducacion(
    hojaParaBase(asistencia.jurisdiccion, base),
    hojaParaBase(nivelActual.jurisdiccion, base),
    hojaParaBase(nivel.jurisdiccion, base),
  )
  const asistenciaPorNombre = indexarDepartamentos(asistencia.departamentos)
  const nivelActualPorNombre = indexarDepartamentos(nivelActual.departamentos)
  const departamentos = nivel.departamentos.map(hojaNivel => {
    const clave = normalizarNombre(hojaNivel.departamento)
    const hojaAsistencia = asistenciaPorNombre.get(clave)
    const hojaNivelActual = nivelActualPorNombre.get(clave)
    if (!hojaAsistencia) {
      throw new Error(
        `Cuadro 1 is missing department ${hojaNivel.departamento}`,
      )
    }
    if (!hojaNivelActual) {
      throw new Error(
        `Cuadro 2 is missing department ${hojaNivel.departamento}`,
      )
    }
    return combinarHojaEducacion(
      hojaParaBase(hojaAsistencia, base),
      hojaParaBase(hojaNivelActual, base),
      hojaParaBase(hojaNivel, base),
    )
  })

  if (
    departamentos.length !== asistencia.departamentos.length ||
    departamentos.length !== nivelActual.departamentos.length
  ) {
    throw new Error(
      `Department counts differ: Cuadro 1 ${asistencia.departamentos.length}, Cuadro 2 ${nivelActual.departamentos.length}, Cuadro 3 ${nivel.departamentos.length}`,
    )
  }

  return { jurisdiccion, departamentos }
}
