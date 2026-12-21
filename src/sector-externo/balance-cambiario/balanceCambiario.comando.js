import {
  extraerBalances,
  periodosAConsultar,
} from '@/sector-externo/balance-cambiario/extraccion/extraerBalanceCambiario.js'
import { construirBalanceCambiario } from '@/sector-externo/balance-cambiario/normalizacion/construirBalanceCambiario.js'
import { escribirRuta, existeRuta, leerRuta } from '@/utils/rutas.js'

const RUTA_SERIE = '/sector-externo/balance-cambiario'
const RUTA_CONCEPTOS = '/sector-externo/balance-cambiario/conceptos'
const RUTA_META = '/sector-externo/balance-cambiario/meta'

export default async function balanceCambiarioComando({
  fetchImpl = fetch,
  ahora = new Date(),
  forzarFull = false,
} = {}) {
  const serieExistente = existeRuta(RUTA_SERIE) ? leerRuta(RUTA_SERIE) : null
  const conceptosExistentes = existeRuta(RUTA_CONCEPTOS)
    ? leerRuta(RUTA_CONCEPTOS)
    : null

  const fechasExistentes = Array.isArray(serieExistente)
    ? serieExistente.map(fila => fila.fecha).filter(Boolean)
    : []

  const periodos = periodosAConsultar({
    fechasExistentes,
    ahora,
    forzarFull,
  })

  console.log(
    `Balance cambiario: consultando ${periodos.length} periodo(s)${
      fechasExistentes.length ? ' (incremental)' : ' (backfill completo)'
    }`,
  )

  const descargados = await extraerBalances(periodos, {
    fetchImpl,
    onProgreso: ({ hechos, total, periodo, publicado }) => {
      if (hechos === total || hechos % 24 === 0) {
        console.log(
          `  ${hechos}/${total} ${periodo}${publicado ? '' : ' (sin publicar)'}`,
        )
      }
    },
  })

  const construido = construirBalanceCambiario({
    existentes: {
      serie: Array.isArray(serieExistente) ? serieExistente : [],
      conceptos: Array.isArray(conceptosExistentes) ? conceptosExistentes : [],
    },
    descargados,
    ahora,
  })

  escribirRuta(RUTA_SERIE, construido.serie, true)
  escribirRuta(RUTA_CONCEPTOS, construido.conceptos, true)
  escribirRuta(RUTA_META, construido.meta, true)

  const muestra = construido.serie.find(fila => fila.fecha === '2026-09-01')
  console.log(
    `Balance cambiario: ${construido.serie.length} meses, ${construido.conceptos.length} filas de conceptos, ${construido.meta.conceptos.length} conceptos en meta`,
  )
  console.log(
    `Cobertura: ${construido.meta.desde} .. ${construido.meta.hasta}`,
  )
  if (muestra) {
    console.log(
      `Muestra 2026-09: cuentaCorriente=${muestra.cuentaCorriente}, compraVentaBilletesPrivado=${muestra.compraVentaBilletesPrivado}, variacionReservas=${muestra.variacionReservas}`,
    )
  }

  return construido
}
