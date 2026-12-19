import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { logGrupo, logError, logMensaje } from '@/log.js'
import { descargarConCache } from '@/finanzas/presupuesto/extraccion/descargas.js'
import {
  FUENTE_PROYECTO,
  aniosProyecto,
  urlsAnio,
} from '@/finanzas/presupuesto/proyecto/catalogo.js'
import {
  parsearFinalidadArchivo,
  parsearIncisosArchivo,
  parsearNinezArchivo,
  parsearRecursosArchivo,
} from '@/finanzas/presupuesto/proyecto/parseo/parsearProyecto.js'

const log = logGrupo({
  fuente: 'extraerProyectoPresupuesto',
  tipo: 'extraccion',
})

export function directorioCacheProyecto() {
  return join(process.cwd(), 'tmp', 'presupuesto-proyecto')
}

function extensionDesdeUrl(url) {
  return url.toLowerCase().endsWith('.xlsx') ? 'xlsx' : 'csv'
}

export async function extraerProyectoPresupuesto() {
  try {
    const cache = directorioCacheProyecto()
    await mkdir(cache, { recursive: true })

    const porAnio = {}
    const fechas = []

    for (const anio of aniosProyecto()) {
      const urls = urlsAnio(anio)
      logMensaje(log, 'Downloading budget bill datasets', { anio })

      const destinos = {}
      for (const [clave, url] of Object.entries(urls)) {
        const destino = join(
          cache,
          `${anio}_${clave}.${extensionDesdeUrl(url)}`,
        )
        const descarga = await descargarConCache(url, destino)
        destinos[clave] = destino
        if (descarga.actualizado) fechas.push(descarga.actualizado)
      }

      const finalidad = await parsearFinalidadArchivo(destinos.funcion)
      const partida = await parsearIncisosArchivo(destinos.partida)
      const recursos = await parsearRecursosArchivo(destinos.recursos)

      porAnio[anio] = {
        anio,
        finalidad,
        partida,
        recursos,
        aperturaPath: destinos.apertura || null,
      }
    }

    const ninez = await parsearNinezArchivo(
      join(cache, '2027_ninez.xlsx'),
      porAnio[2027].finalidad.gastoTotal,
      porAnio[2027].aperturaPath,
    )

    const actualizado =
      fechas.filter(Boolean).sort().at(-1) ||
      new Date().toISOString().slice(0, 10)

    return {
      fuente: FUENTE_PROYECTO,
      actualizado,
      anios: aniosProyecto(),
      porAnio,
      ninez,
    }
  } catch (error) {
    logError(log, error)
    throw error
  }
}
