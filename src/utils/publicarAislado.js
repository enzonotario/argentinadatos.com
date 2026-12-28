import { escribirRuta, existeRuta, leerRuta } from '@/utils/rutas.js'

export function leerRutaSiExiste(ruta) {
  return existeRuta(ruta) ? leerRuta(ruta) : null
}

// Runs a dataset update without letting its failure stop the command group.
// Nothing is written until every resource is built, and a failed write
// restores the previously published files.
export async function publicarAislado(nombre, preparar) {
  try {
    const { resultado, rutas } = await preparar()
    const previas = rutas.map(([ruta]) => [ruta, leerRutaSiExiste(ruta)])
    try {
      for (const [ruta, contenido] of rutas) {
        if (escribirRuta(ruta, contenido, true) === false) {
          throw new Error(`Could not write ${ruta}`)
        }
      }
    } catch (error) {
      for (const [ruta, contenido] of previas) {
        if (contenido != null) escribirRuta(ruta, contenido, true)
      }
      throw error
    }
    return resultado
  } catch (error) {
    console.error(
      `${nombre}: error, se conservan los datos anteriores. ${error?.stack || error}`,
    )
    return { error: error?.message || String(error) }
  }
}

export function exigirSinRetroceso(nombre, anterior, nuevo) {
  if (anterior && nuevo < anterior) {
    throw new Error(
      `${nombre}: source ends at ${nuevo}, older than published ${anterior}`,
    )
  }
}
