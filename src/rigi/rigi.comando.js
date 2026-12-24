import extraerRigi from '@/rigi/extraccion/extraerRigi.js'
import {
  construirEvaluacion,
  construirProyectos,
  filasDataset,
} from '@/rigi/normalizacion/construirRigi.js'
import { escribirRuta } from '@/utils/rutas.js'

const RUTA_PROYECTOS = '/rigi/proyectos'
const RUTA_EVALUACION = '/rigi/evaluacion'

/**
 * @param {{ fetchImpl?: typeof fetch }} [opciones]
 */
export default async function rigiComando({ fetchImpl = fetch } = {}) {
  const extraido = await extraerRigi({ fetchImpl })
  const filas = filasDataset(extraido.dataset)
  const proyectos = construirProyectos(filas)
  const evaluacion = construirEvaluacion(extraido.evaluacion)

  if (!proyectos.length) {
    throw new Error('RIGI: la normalización no produjo proyectos')
  }

  escribirRuta(RUTA_PROYECTOS, proyectos, true)
  escribirRuta(RUTA_EVALUACION, evaluacion, true)

  const inversion = proyectos.reduce((suma, fila) => suma + fila.inversion, 0)
  console.log(
    `RIGI: ${filas.length} filas, ${proyectos.length} proyectos, inversión ${inversion}`,
  )
  console.log(
    `RIGI evaluación: ${evaluacion.cantidad} proyectos, inversión ${evaluacion.inversion}, empleos ${evaluacion.empleos}`,
  )
  if (proyectos[0]) {
    console.log(
      `RIGI mayor inversión: ${proyectos[0].nombre} (${proyectos[0].inversion})`,
    )
  }

  return { proyectos, evaluacion }
}
