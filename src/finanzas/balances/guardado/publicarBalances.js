import fs from 'node:fs'
import { escribirRuta, existeRuta, leerRuta } from '@/utils/rutas.js'
import {
  construirEntidad,
  presentacionDesdeDetalle,
} from '../construirBalances.js'

const RUTA = 'finanzas/balances'

function escribir(ruta, contenido, minificar) {
  if (escribirRuta(ruta, contenido, minificar) === false) {
    throw new Error(`No se pudo escribir ${ruta}`)
  }
}

export function publicarBalances(repositorio) {
  const entidades = []
  const ultimos = []

  for (const entidad of repositorio.entidadesConPresentaciones()) {
    const publicacion = construirEntidad(
      entidad,
      repositorio.presentacionesDe(entidad.cuit),
    )
    for (const detalle of publicacion.detalles) {
      escribir(`${RUTA}/${entidad.cuit}/${detalle.id}`, detalle, true)
    }
    escribir(`${RUTA}/${entidad.cuit}`, publicacion.historial)
    entidades.push(publicacion.entidad)
    if (publicacion.ultimo) ultimos.push(publicacion.ultimo)
  }

  const porNombre = (a, b) =>
    a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }) ||
    a.cuit.localeCompare(b.cuit)
  escribir(`${RUTA}/entidades`, entidades.sort(porNombre))
  escribir(`${RUTA}/ultimos`, ultimos.sort(porNombre))

  return { entidades: entidades.length, ultimos: ultimos.length }
}

/**
 * Agrega a la base lo publicado que le falte. Permite reconstruirla sin el
 * SQLite y evita que una base desactualizada quite datos ya publicados.
 */
export function importarPublicados(repositorio) {
  if (!existeRuta(`${RUTA}/entidades`)) return 0

  const procesados = repositorio.idsProcesados()
  let importadas = 0
  for (const { cuit, nombre, categoria, estado } of leerRuta(
    `${RUTA}/entidades`,
  )) {
    const faltantes = fs
      .readdirSync(`datos/v1/${RUTA}/${cuit}`, { withFileTypes: true })
      .filter(d => d.isDirectory() && !procesados.has(Number(d.name)))
    if (!faltantes.length) continue

    repositorio.guardarEntidades([{ cuit, nombre, categoria, estado }])
    for (const { name } of faltantes) {
      const detalle = leerRuta(`${RUTA}/${cuit}/${name}`)
      if (!detalle)
        throw new Error(`Detalle publicado ilegible: ${cuit}/${name}`)
      const presentacion = presentacionDesdeDetalle(detalle)
      repositorio.registrarListado(cuit, [presentacion])
      repositorio.guardarPresentacion(presentacion.id, presentacion)
      importadas++
    }
  }
  return importadas
}
