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
  anioDesdeTexto,
  tasaCuadro,
  trimestreDesdeTexto,
} from '@/eph/parseo/valores.js'

const HOJAS_TASA = [
  { hoja: 'Cuadro 1.6', campo: 'tasa_de_actividad', etiqueta: 'actividad' },
  { hoja: 'Cuadro 1.7', campo: 'tasa_de_empleo', etiqueta: 'empleo' },
  {
    hoja: 'Cuadro 1.8',
    campo: 'tasa_de_desocupacion',
    etiqueta: 'desocupacion',
  },
  {
    hoja: 'Cuadro 1.10',
    campo: 'tasa_de_subocupacion',
    etiqueta: 'subocupacion',
  },
]

function columnasTrimestre(filaAnio, filaTrimestre) {
  const columnas = []
  let anio = null
  const ancho = Math.max(filaAnio.length, filaTrimestre.length)

  for (let i = 1; i < ancho; i++) {
    const hallado = anioDesdeTexto(filaAnio[i])
    if (hallado) anio = hallado
    const trimestre = trimestreDesdeTexto(filaTrimestre[i])
    if (!anio || !trimestre) continue
    columnas.push({
      indice: i,
      anio,
      trimestre,
      periodo: `${anio}-T${trimestre}`,
    })
  }

  if (!columnas.length) {
    throw new Error('Labor series sheet is missing quarter columns')
  }
  return columnas
}

function parsearHojaTasa(filas, campo, etiqueta) {
  const filaAnio = encontrarFila(
    filas,
    fila => fila.some(celda => anioDesdeTexto(celda)),
    `${etiqueta} year headers`,
  )
  const filaTrimestre = encontrarFila(
    filas,
    fila => fila.some(celda => trimestreDesdeTexto(celda)),
    `${etiqueta} quarter headers`,
  )
  const columnas = columnasTrimestre(
    filas[filaAnio] || [],
    filas[filaTrimestre] || [],
  )
  const porClave = new Map()
  const encontradas = new Set()

  for (const fila of filas.slice(filaTrimestre + 1)) {
    const area = resolverFilaCuadro(fila?.[0], etiqueta)
    if (!area) continue
    encontradas.add(area.id)

    for (const columna of columnas) {
      const clave = `${area.id}|${columna.periodo}`
      porClave.set(clave, {
        area,
        anio: columna.anio,
        trimestre: columna.trimestre,
        valor: tasaCuadro(fila[columna.indice]),
      })
    }
  }

  exigirAreasCuadro(encontradas, etiqueta)
  return porClave
}

export function parsearLibroMercado(buffer) {
  const libro = leerLibroEph(buffer)
  const mapas = HOJAS_TASA.map(item => ({
    ...item,
    valores: parsearHojaTasa(
      hojaPorNombre(libro, item.hoja).filas,
      item.campo,
      `Labor table ${item.etiqueta}`,
    ),
  }))

  const claves = new Set()
  for (const mapa of mapas) {
    for (const clave of mapa.valores.keys()) claves.add(clave)
  }

  const filas = []
  for (const clave of claves) {
    const base = mapas[0].valores.get(clave)
    if (!base) {
      throw new Error(`Labor table actividad is missing ${clave}`)
    }
    const fila = {
      area_geografica_nom: base.area.nombre,
      area_geografica_cod: base.area.codigo,
      periodo: `${base.anio}${base.trimestre}T`,
      anio: base.anio,
      trimestre: base.trimestre,
      tasa_de_actividad: null,
      tasa_de_empleo: null,
      tasa_de_empleo_formal: null,
      tasa_de_empleo_informal: null,
      tasa_de_desocupacion: null,
      tasa_de_subocupacion: null,
    }
    for (const mapa of mapas) {
      const item = mapa.valores.get(clave)
      if (!item) {
        throw new Error(`Labor table ${mapa.etiqueta} is missing ${clave}`)
      }
      fila[mapa.campo] = item.valor
    }
    filas.push(fila)
  }

  if (!filas.length) {
    throw new Error('Labor workbook produced no rows')
  }
  return filas
}
