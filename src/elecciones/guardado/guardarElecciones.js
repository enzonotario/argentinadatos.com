import { RECUENTOS } from '@/elecciones/catalogo.js'
import { leerRutaSiExiste } from '@/utils/publicarAislado.js'

export const RUTA_ELECCIONES = '/elecciones'

export function rutaEleccion(id) {
  return `${RUTA_ELECCIONES}/${id}`
}

export function rutaCalendario(anio) {
  return `${RUTA_ELECCIONES}/calendario/${anio}`
}

// Each count type has its own path so one never replaces the other.
export function rutaResultados(id, cargo, recuento = 'provisorio') {
  if (!RECUENTOS.includes(recuento)) {
    throw new Error(`Unknown recuento ${recuento}`)
  }
  const base = `${rutaEleccion(id)}/resultados/${cargo}`
  return recuento === 'provisorio' ? base : `${base}/${recuento}`
}

export function rutasResultados({ provincias, departamentos }) {
  const { eleccionId, cargo, recuento } = provincias
  if (!recuento || departamentos.recuento !== recuento) {
    throw new Error(`Missing or mixed recuento for ${eleccionId}/${cargo}`)
  }
  const ruta = rutaResultados(eleccionId, cargo, recuento)
  const rutas = [
    [ruta, provincias],
    [`${ruta}/departamentos`, departamentos],
  ]
  for (const [destino] of rutas) {
    const previo = leerRutaSiExiste(destino)
    if (previo?.recuento && previo.recuento !== recuento) {
      throw new Error(
        `${destino} holds ${previo.recuento} results and cannot take ${recuento}`,
      )
    }
  }
  return rutas
}

export function resultadosPublicados(id, cargo) {
  const publicados = []
  for (const recuento of RECUENTOS) {
    const ruta = rutaResultados(id, cargo, recuento)
    const contenido = leerRutaSiExiste(ruta)
    if (contenido?.recuento === recuento && contenido.resultados?.length) {
      publicados.push({ cargo, recuento, ruta: `/v1${ruta}` })
    }
  }
  return publicados
}
