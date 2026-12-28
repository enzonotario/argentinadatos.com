import { limpiarNombreCuadro } from '@/eph/normalizacion/areas.js'
import { encontrarFila } from '@/eph/parseo/hojas.js'
import {
  anioDesdeTexto,
  claveCelda,
  textoCelda,
  trimestreDesdeTexto,
} from '@/eph/parseo/valores.js'

export function trimestreEncabezado(celda) {
  const clave = claveCelda(limpiarNombreCuadro(textoCelda(celda)))
  const match = clave.match(/^([1-4])(?:\s*(?:er|ro|do|to))?\s+trimestre$/)
  return match ? trimestreDesdeTexto(match[1]) : null
}

export function anioEncabezado(celda) {
  if (typeof celda === 'number') {
    return Number.isInteger(celda) && celda >= 1900 && celda <= 2200
      ? celda
      : null
  }
  const limpio = limpiarNombreCuadro(textoCelda(celda))
  const clave = claveCelda(limpio)
  if (/^ano \d{4}$/.test(clave)) return anioDesdeTexto(limpio)
  if (/^\d{4}$/.test(clave)) return Number(clave)
  return null
}

// Strictly maps workbook columns to quarters from the year and quarter header
// rows. Any header cell that cannot be resolved aborts the parse.
export function columnasTrimestreEstrictas(
  filas,
  etiqueta,
  { desde = 1, ignorar = [] } = {},
) {
  const indiceTrimestre = encontrarFila(
    filas,
    fila => fila.slice(desde).some(celda => trimestreEncabezado(celda)),
    `${etiqueta} quarter headers`,
  )
  let indiceAnio = -1
  for (let i = indiceTrimestre - 1; i >= 0; i--) {
    if ((filas[i] || []).slice(desde).some(celda => anioEncabezado(celda))) {
      indiceAnio = i
      break
    }
  }
  if (indiceAnio < 0) throw new Error(`Missing ${etiqueta} year headers`)

  const filaAnio = filas[indiceAnio] || []
  const filaTrimestre = filas[indiceTrimestre] || []
  const ancho = Math.max(filaAnio.length, filaTrimestre.length)
  const columnas = []
  let anio = null
  let encabezadoAnio = null
  let anterior = 0

  for (let i = desde; i < ancho; i++) {
    const celdaAnio = filaAnio[i]
    if (textoCelda(celdaAnio)) {
      const hallado = anioEncabezado(celdaAnio)
      if (!hallado) {
        throw new Error(
          `${etiqueta}: unresolved year header "${textoCelda(celdaAnio)}" at column ${i}`,
        )
      }
      anio = hallado
      encabezadoAnio = textoCelda(celdaAnio)
    }

    const celdaTrimestre = textoCelda(filaTrimestre[i])
    if (!celdaTrimestre) continue
    if (ignorar.includes(claveCelda(celdaTrimestre))) continue

    const trimestre = trimestreEncabezado(celdaTrimestre)
    if (!trimestre || !anio) {
      throw new Error(
        `${etiqueta}: unresolved quarter header "${celdaTrimestre}" at column ${i}`,
      )
    }
    const orden = anio * 10 + trimestre
    if (orden <= anterior) {
      throw new Error(
        `${etiqueta}: quarter ${anio}-T${trimestre} at column ${i} is out of order`,
      )
    }
    anterior = orden
    columnas.push({
      indice: i,
      anio,
      trimestre,
      periodo: `${anio}-T${trimestre}`,
      encabezadoAnio,
      encabezadoTrimestre: celdaTrimestre,
    })
  }

  if (!columnas.length) throw new Error(`Missing ${etiqueta} quarter columns`)
  return { columnas, indiceTrimestre }
}
