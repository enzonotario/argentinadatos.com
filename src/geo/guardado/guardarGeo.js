import { escribirRuta } from '@/utils/rutas.js'

export function guardarGeojson(ruta, coleccion) {
  return escribirRuta(ruta, coleccion, true)
}

export function guardarJson(ruta, contenido) {
  return escribirRuta(ruta, contenido, true)
}
