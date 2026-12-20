import {
  claveCelda,
  filaTotal,
  leerHojasCuadro,
  nombreDepartamentoDesdeTitulo,
  parsearEnteroCenso,
  tituloHoja,
} from '@/censo/2022/hogares/parseo/hojas.js'

function mapaColumnas(filas) {
  const filaGrupo = filas.find(fila =>
    (fila || []).some(celda =>
      claveCelda(celda).includes('tiene internet en la vivienda'),
    ),
  )
  const filaDetalle = filas[filas.indexOf(filaGrupo) + 1] || []
  if (!filaGrupo) {
    throw new Error('Internet table is missing the internet header')
  }

  let grupoActual = null
  const columnas = {}

  for (let i = 0; i < Math.max(filaGrupo.length, filaDetalle.length); i++) {
    const grupo = claveCelda(filaGrupo[i])
    if (grupo) grupoActual = grupo

    const detalle = claveCelda(filaDetalle[i])
    if (
      grupoActual?.includes('tiene internet en la vivienda') &&
      !grupoActual.startsWith('no ')
    ) {
      if (detalle === 'total' || (!detalle && columnas.internet == null)) {
        columnas.internet = i
      }
      if (detalle.startsWith('tiene computadora')) {
        columnas.computadoraConInternet = i
      }
    }

    if (grupoActual?.includes('no tiene internet en la vivienda')) {
      if (detalle.startsWith('tiene computadora')) {
        columnas.computadoraSinInternet = i
      }
    }
  }

  if (
    columnas.internet == null ||
    columnas.computadoraConInternet == null ||
    columnas.computadoraSinInternet == null
  ) {
    throw new Error('Internet table is missing a required column')
  }

  return columnas
}

export function parsearHojaInternet(filas) {
  const columnas = mapaColumnas(filas)
  const totalFila = filaTotal(filas)
  const total = parsearEnteroCenso(totalFila[1])
  const internet = parsearEnteroCenso(totalFila[columnas.internet])
  const computadora =
    parsearEnteroCenso(totalFila[columnas.computadoraConInternet]) +
    parsearEnteroCenso(totalFila[columnas.computadoraSinInternet])

  if (internet > total) {
    throw new Error(`Internet count ${internet} exceeds households ${total}`)
  }
  if (computadora > total) {
    throw new Error(`Computer count ${computadora} exceeds households ${total}`)
  }

  return {
    titulo: tituloHoja(filas),
    total,
    indicadores: { internet, computadora },
  }
}

export function parsearLibroInternet(buffer) {
  const hojas = leerHojasCuadro(buffer).map(item => {
    const parseada = parsearHojaInternet(item.filas)
    return {
      hoja: item.hoja,
      ...parseada,
      departamento: nombreDepartamentoDesdeTitulo(parseada.titulo),
    }
  })

  const jurisdiccion = hojas.find(hoja => !hoja.departamento)
  const departamentos = hojas.filter(hoja => hoja.departamento)
  if (!jurisdiccion) {
    throw new Error('Internet workbook is missing the jurisdiction total sheet')
  }

  return { jurisdiccion, departamentos }
}
