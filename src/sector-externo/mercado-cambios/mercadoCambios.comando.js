import {
  extraerMercados,
  extraerSectores,
  fechaDesdePeriodo,
  periodosAConsultar,
} from '@/sector-externo/mercado-cambios/extraccion/extraerMercadoCambios.js'
import { construirMercadoCambios } from '@/sector-externo/mercado-cambios/normalizacion/construirMercadoCambios.js'
import { escribirRuta, existeRuta, leerRuta } from '@/utils/rutas.js'

const RUTA_SERIE = '/sector-externo/mercado-cambios'
const RUTA_CONCEPTOS = '/sector-externo/mercado-cambios/conceptos'
const RUTA_META = '/sector-externo/mercado-cambios/meta'
const RUTA_SECTORES = '/sector-externo/mercado-cambios/sectores'

function fechasDe(ruta) {
  if (!existeRuta(ruta)) return []
  const datos = leerRuta(ruta)
  if (!Array.isArray(datos)) return []
  return [...new Set(datos.map(fila => fila.fecha).filter(Boolean))]
}

export default async function mercadoCambiosComando({
  fetchImpl = fetch,
  ahora = new Date(),
  forzarFull = false,
} = {}) {
  const serieExistente = existeRuta(RUTA_SERIE) ? leerRuta(RUTA_SERIE) : null
  const conceptosExistentes = existeRuta(RUTA_CONCEPTOS)
    ? leerRuta(RUTA_CONCEPTOS)
    : null
  const sectoresExistentes = existeRuta(RUTA_SECTORES)
    ? leerRuta(RUTA_SECTORES)
    : null

  const periodosMercado = periodosAConsultar({
    fechasExistentes: fechasDe(RUTA_SERIE),
    ahora,
    forzarFull,
  })
  const periodosSectores = periodosAConsultar({
    fechasExistentes: fechasDe(RUTA_SECTORES),
    ahora,
    forzarFull,
  })

  console.log(
    `Mercado de cambios: consultando ${periodosMercado.length} periodo(s) de mercado${
      fechasDe(RUTA_SERIE).length ? ' (incremental)' : ' (backfill completo)'
    }`,
  )

  const descargadosMercado = await extraerMercados(periodosMercado, {
    fetchImpl,
    onProgreso: ({ hechos, total, periodo, publicado }) => {
      if (hechos === total || hechos % 24 === 0) {
        console.log(
          `  mercado ${hechos}/${total} ${periodo}${publicado ? '' : ' (sin publicar)'}`,
        )
      }
    },
  })

  console.log(
    `Mercado de cambios: consultando ${periodosSectores.length} periodo(s) de sectores${
      fechasDe(RUTA_SECTORES).length ? ' (incremental)' : ' (backfill completo)'
    }`,
  )

  const descargadosSectores = await extraerSectores(periodosSectores, {
    fetchImpl,
    onProgreso: ({ hechos, total, periodo, publicado }) => {
      if (hechos === total || hechos % 24 === 0) {
        console.log(
          `  sectores ${hechos}/${total} ${periodo}${publicado ? '' : ' (sin publicar)'}`,
        )
      }
    },
  })

  const construido = construirMercadoCambios({
    existentes: {
      serie: Array.isArray(serieExistente) ? serieExistente : [],
      conceptos: Array.isArray(conceptosExistentes) ? conceptosExistentes : [],
      sectores: Array.isArray(sectoresExistentes) ? sectoresExistentes : [],
    },
    descargadosMercado,
    descargadosSectores,
    ahora,
  })

  escribirRuta(RUTA_SERIE, construido.serie, true)
  escribirRuta(RUTA_CONCEPTOS, construido.conceptos, true)
  escribirRuta(RUTA_SECTORES, construido.sectores, true)
  escribirRuta(RUTA_META, construido.meta, true)

  const muestra = construido.serie.find(fila => fila.fecha === '2026-09-01')
  console.log(
    `Mercado de cambios: ${construido.serie.length} meses, ${construido.conceptos.length} filas de conceptos, ${construido.sectores.length} filas de sectores, ${construido.meta.conceptos.length} conceptos en meta`,
  )
  console.log(
    `Cobertura mercado: ${construido.meta.desde} .. ${construido.meta.hasta}`,
  )
  console.log(
    `Cobertura sectores: ${construido.meta.sectoresDesde} .. ${construido.meta.sectoresHasta}`,
  )
  if (muestra) {
    console.log(
      `Muestra 2026-09: ingresos=${muestra.ingresos}, egresos=${muestra.egresos}, neto=${muestra.neto}, resultado=${muestra.resultado}`,
    )
  }

  const muestraSector = construido.sectores.find(
    fila => fila.fecha === fechaDesdePeriodo('202609') && fila.sector === 20,
  )
  if (muestraSector) {
    console.log(
      `Muestra 2026-09 sector 20: neto=${muestraSector.neto}, ingresos=${muestraSector.ingresos}, egresos=${muestraSector.egresos}`,
    )
  }

  return construido
}
