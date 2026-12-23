import {
  CAUDALES_URL,
  FRECUENCIA,
  FUENTE,
  FUENTE_URL,
  NOTAS_META,
  RECURSOS_EMBALSES,
  UNIDAD_CAUDAL,
  UNIDAD_NIVEL,
} from '@/energia/aic/catalogo.js'
import {
  extraerCaudalesProgramados,
  extraerDetallesEmbalses,
  extraerListaEmbalses,
} from '@/energia/aic/extraccion/extraerAic.js'
import {
  construirSnapshotEmbalse,
  filaSerieDesdeSnapshot,
  upsertSerieDiaria,
  upsertSnapshot,
} from '@/energia/aic/normalizacion/construirEmbalses.js'
import { horaArgentina } from '@/energia/aic/normalizacion/texto.js'
import { hoyArgentina } from '@/energia/cammesa/normalizacion/fechas.js'
import { escribirRuta, existeRuta, leerRuta } from '@/utils/rutas.js'

const RUTA_SNAPSHOT = '/energia/embalses'
const RUTA_SERIE = '/energia/embalses/serie'
const RUTA_CAUDALES = '/energia/embalses/caudales-programados'
const RUTA_META = '/energia/embalses/meta'

function leerSerie(ruta) {
  if (!existeRuta(ruta)) return []
  const datos = leerRuta(ruta)
  return Array.isArray(datos) ? datos : []
}

function rango(serie) {
  if (!serie.length) return { desde: null, hasta: null }
  const fechas = serie
    .map(fila => fila.fecha)
    .filter(Boolean)
    .sort()
  return { desde: fechas[0], hasta: fechas[fechas.length - 1] }
}

/**
 * @param {{ fetchImpl?: typeof fetch, ahora?: Date }} [opciones]
 */
export default async function embalsesComando({
  fetchImpl = fetch,
  ahora = new Date(),
} = {}) {
  const fecha = hoyArgentina(ahora)
  const hora = horaArgentina(ahora)

  const lista = await extraerListaEmbalses({ fetchImpl })
  console.log(`AIC: ${lista.length} embalses en el listado`)

  const detalles = await extraerDetallesEmbalses(lista, { fetchImpl })
  const nuevos = []

  for (const { lista: filaLista, detalle } of detalles) {
    if (detalle.otros && Object.keys(detalle.otros).length) {
      console.log(
        `AIC: etiquetas no mapeadas en ${detalle.nombre || filaLista.nombre}: ${Object.keys(detalle.otros).join(', ')}`,
      )
    }
    nuevos.push(construirSnapshotEmbalse(filaLista, detalle, { fecha, hora }))
  }

  const snapshot = upsertSnapshot(leerSerie(RUTA_SNAPSHOT), nuevos)
  escribirRuta(RUTA_SNAPSHOT, snapshot, true)

  const serieNueva = nuevos.map(filaSerieDesdeSnapshot)
  const serie = upsertSerieDiaria(leerSerie(RUTA_SERIE), serieNueva)
  escribirRuta(RUTA_SERIE, serie, true)

  let caudales = null
  try {
    caudales = await extraerCaudalesProgramados({ fetchImpl })
    escribirRuta(
      RUTA_CAUDALES,
      {
        fechaPublicacion: caudales.fechaPublicacion,
        embalses: caudales.embalses,
      },
      true,
    )
  } catch (error) {
    console.error(
      'AIC: no se pudieron actualizar los caudales programados; se conserva la última captura',
      error,
    )
    if (!existeRuta(RUTA_CAUDALES)) throw error
  }

  const cobertura = rango(serie)
  const meta = {
    fuente: FUENTE,
    fuenteUrl: FUENTE_URL,
    caudalesUrl: CAUDALES_URL,
    actualizado: fecha,
    hora,
    frecuencia: FRECUENCIA,
    unidades: {
      nivel: UNIDAD_NIVEL,
      caudal: UNIDAD_CAUDAL,
      posicionNormal: '%',
    },
    serieDesde: cobertura.desde,
    serieHasta: cobertura.hasta,
    embalses: snapshot.length,
    recursos: RECURSOS_EMBALSES,
    notas: NOTAS_META,
  }
  escribirRuta(RUTA_META, meta, true)

  const piedra = snapshot.find(fila => fila.id === 'piedra-del-aguila')
  console.log(
    `AIC: snapshot ${snapshot.length} embalses, serie ${serie.length} filas (${cobertura.desde} .. ${cobertura.hasta})`,
  )
  if (piedra) {
    console.log(
      `AIC Piedra del Águila ${piedra.fecha} ${piedra.hora}: nivel ${piedra.nivelActual} msnm, posición ${piedra.posicionNormal}%`,
    )
  }

  return { snapshot, serie, caudales, meta }
}

/**
 * Attach AIC discovery links to the CAMMESA /energia index documents.
 */
export function enlazarEmbalsesEnIndiceEnergia() {
  for (const ruta of ['/energia', '/energia/meta']) {
    if (!existeRuta(ruta)) continue
    const meta = leerRuta(ruta)
    if (!meta || typeof meta !== 'object' || Array.isArray(meta)) continue
    meta.embalses = {
      fuente: 'AIC',
      ...RECURSOS_EMBALSES,
    }
    escribirRuta(ruta, meta, true)
  }
}
