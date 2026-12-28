import { extraerLibroCgi } from '@/actividad/generacion-ingreso/extraccion/extraerCgi.js'
import {
  construirCgi,
  inconsistenciasCgi,
} from '@/actividad/generacion-ingreso/normalizacion/construirCgi.js'
import { parsearLibroCgi } from '@/actividad/generacion-ingreso/parseo/parsearCgi.js'
import {
  exigirSinRetroceso,
  leerRutaSiExiste,
  publicarAislado,
} from '@/utils/publicarAislado.js'

export default async function generacionIngresoComando({
  fetchImpl = fetch,
  ahora = new Date(),
  cacheDir,
  extraer = extraerLibroCgi,
} = {}) {
  const nombre = 'Generación del ingreso'
  const base = '/actividad/generacion-ingreso'
  return publicarAislado(nombre, async () => {
    const libro = await extraer({
      fetchImpl,
      ahora,
      ...(cacheDir ? { cacheDir } : {}),
    })
    const construido = construirCgi(parsearLibroCgi(libro.buffer), {
      actualizado: ahora.toISOString().slice(0, 10),
      fuenteUrl: libro.url,
    })
    exigirSinRetroceso(
      nombre,
      leerRutaSiExiste(base)?.ultimoPeriodo,
      construido.meta.ultimoPeriodo,
    )

    for (const item of inconsistenciasCgi(construido)) {
      console.warn(
        `${nombre}: los componentes de ${item.campo} no suman el total en ${item.periodo} ${item.sectorId}`,
      )
    }
    console.log(
      `${nombre}: ${construido.puestos.length} filas de puestos, ${construido.ingresos.length} de ingresos, último ${construido.meta.ultimoPeriodo}, fuente ${libro.url}`,
    )

    return {
      resultado: construido,
      rutas: [
        [`${base}/puestos`, construido.puestos],
        [`${base}/ingresos`, construido.ingresos],
        [base, construido.meta],
      ],
    }
  })
}
