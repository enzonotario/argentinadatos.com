import {
  exigirAreasCuadro,
  resolverFilaCuadro,
} from '@/eph/parseo/areasCuadro.js'
import {
  encontrarFila,
  hojaPorNombre,
  leerLibroEph,
} from '@/eph/parseo/hojas.js'
import {
  claveCelda,
  periodoPobrezaDesdeTexto,
  tasaCuadro,
} from '@/eph/parseo/valores.js'

function columnasPeriodo(filaPeriodo, filaUnidad) {
  const columnas = []
  let periodo = null

  const ancho = Math.max(filaPeriodo.length, filaUnidad.length)
  for (let i = 1; i < ancho; i++) {
    const hallado = periodoPobrezaDesdeTexto(filaPeriodo[i])
    if (hallado) periodo = hallado
    if (!periodo) continue

    const unidad = claveCelda(filaUnidad[i])
    if (unidad === 'hogares' || unidad === 'personas') {
      columnas.push({ indice: i, periodo, unidad })
    }
  }

  if (!columnas.length) {
    throw new Error('Poverty series sheet is missing semester columns')
  }
  return columnas
}

function parsearCuadroIncidencia(filas, campoHogares, campoPersonas, etiqueta) {
  const filaPeriodo = encontrarFila(
    filas,
    fila => fila.some(celda => periodoPobrezaDesdeTexto(celda)),
    `${etiqueta} semester headers`,
  )
  const filaUnidad = encontrarFila(
    filas,
    fila =>
      fila.some(celda => claveCelda(celda) === 'hogares') &&
      fila.some(celda => claveCelda(celda) === 'personas'),
    `${etiqueta} hogares/personas headers`,
  )
  const columnas = columnasPeriodo(
    filas[filaPeriodo] || [],
    filas[filaUnidad] || [],
  )
  const porClave = new Map()
  const encontradas = new Set()

  for (const fila of filas.slice(filaUnidad + 1)) {
    const area = resolverFilaCuadro(fila?.[0], etiqueta)
    if (!area) continue
    encontradas.add(area.id)

    for (const columna of columnas) {
      const clave = `${area.id}|${columna.periodo.periodo}`
      if (!porClave.has(clave)) {
        porClave.set(clave, {
          area_geografica_nom: area.nombre,
          area_geografica_cod: area.codigo,
          periodo: `${columna.periodo.anio}${columna.periodo.semestre}S`,
          anio: columna.periodo.anio,
          semestre: columna.periodo.semestre,
          tasa_pobreza_hogares: null,
          tasa_pobreza_personas: null,
          tasa_indigencia_hogares: null,
          tasa_indigencia_personas: null,
        })
      }
      const destino = porClave.get(clave)
      const campo = columna.unidad === 'hogares' ? campoHogares : campoPersonas
      destino[campo] = tasaCuadro(fila[columna.indice])
    }
  }

  exigirAreasCuadro(encontradas, etiqueta)
  return porClave
}

export function parsearLibroPobreza(buffer) {
  const libro = leerLibroEph(buffer)
  const pobreza = parsearCuadroIncidencia(
    hojaPorNombre(libro, 'Cuadro 4.3').filas,
    'tasa_pobreza_hogares',
    'tasa_pobreza_personas',
    'Poverty table 4.3',
  )
  const indigencia = parsearCuadroIncidencia(
    hojaPorNombre(libro, 'Cuadro 4.4').filas,
    'tasa_indigencia_hogares',
    'tasa_indigencia_personas',
    'Poverty table 4.4',
  )

  const filas = []
  for (const [clave, fila] of pobreza) {
    const extra = indigencia.get(clave)
    if (!extra) {
      throw new Error(`Poverty table 4.4 is missing ${clave}`)
    }
    filas.push({
      ...fila,
      tasa_indigencia_hogares: extra.tasa_indigencia_hogares,
      tasa_indigencia_personas: extra.tasa_indigencia_personas,
    })
  }

  if (!filas.length) {
    throw new Error('Poverty workbook produced no rows')
  }
  return filas
}
