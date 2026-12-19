import geoComando from '@/geo/geo.comando.js'

export async function cronGeo() {
  try {
    await geoComando()
  } catch (error) {
    console.error('Error al extraer geografía y población', error)
  }
}
