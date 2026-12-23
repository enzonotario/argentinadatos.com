import {
  FRECUENCIA,
  FUENTE,
  FUENTE_URL,
  NOTAS_META,
  RECURSOS,
  UNIDADES,
  URL_ESTACIONES,
  URL_ESTADO_TIEMPO,
  URL_PRONOSTICO,
  URL_REGTEMP,
} from '@/clima/smn/catalogo.js'
import {
  extraerEstaciones,
  extraerEstadoTiempo,
  extraerPronostico,
  extraerRegtemp,
} from '@/clima/smn/extraccion/extraerSmn.js'
import {
  construirCatalogoPublico,
  construirEstadoTiempo,
  construirPronostico,
  coberturaTemperaturas,
  fusionarTemperaturas,
} from '@/clima/smn/normalizacion/construirClima.js'
import { parsearEstaciones } from '@/clima/smn/parseo/parsearEstaciones.js'
import { parsearEstadoTiempo } from '@/clima/smn/parseo/parsearEstadoTiempo.js'
import { parsearPronostico } from '@/clima/smn/parseo/parsearPronostico.js'
import { parsearRegtemp } from '@/clima/smn/parseo/parsearRegtemp.js'
import { hoyArgentina } from '@/energia/cammesa/normalizacion/fechas.js'
import { horaArgentina } from '@/energia/aic/normalizacion/texto.js'
import { escribirRuta, existeRuta, leerRuta } from '@/utils/rutas.js'

const RUTA_INDICE = '/clima'
const RUTA_META = '/clima/meta'
const RUTA_ESTADO = '/clima/estado-tiempo'
const RUTA_PRONOSTICO = '/clima/pronostico'
const RUTA_ESTACIONES = '/clima/estaciones'
const RUTA_TEMPERATURAS = '/clima/temperaturas'

function leerJson(ruta, fallback) {
  if (!existeRuta(ruta)) return fallback
  const datos = leerRuta(ruta)
  return datos == null ? fallback : datos
}

async function capturar(nombre, fn, previo) {
  try {
    return { ok: true, valor: await fn() }
  } catch (error) {
    console.error(`Clima: falló ${nombre}`, error)
    if (previo !== undefined) return { ok: false, valor: previo, error }
    throw error
  }
}

/**
 * @param {{ fetchImpl?: typeof fetch, ahora?: Date }} [opciones]
 */
export default async function climaComando({
  fetchImpl = fetch,
  ahora = new Date(),
} = {}) {
  const fecha = hoyArgentina(ahora)
  const hora = horaArgentina(ahora)

  const previoEstaciones = leerJson(RUTA_ESTACIONES, [])
  const previoEstado = leerJson(RUTA_ESTADO, [])
  const previoPronostico = leerJson(RUTA_PRONOSTICO, [])
  const previoTemperaturas = leerJson(RUTA_TEMPERATURAS, [])

  const [estacionesCap, estadoCap, pronosticoCap, regtempCap] =
    await Promise.all([
      capturar(
        'el catálogo de estaciones',
        async () => parsearEstaciones(await extraerEstaciones({ fetchImpl })),
        Array.isArray(previoEstaciones) && previoEstaciones.length
          ? previoEstaciones
          : undefined,
      ),
      capturar(
        'el estado del tiempo',
        async () =>
          parsearEstadoTiempo(await extraerEstadoTiempo({ fetchImpl })),
        Array.isArray(previoEstado) && previoEstado.length
          ? previoEstado
          : undefined,
      ),
      capturar(
        'el pronóstico a 5 días',
        async () => parsearPronostico(await extraerPronostico({ fetchImpl })),
        Array.isArray(previoPronostico) && previoPronostico.length
          ? previoPronostico
          : undefined,
      ),
      capturar(
        'el registro de temperaturas',
        async () => parsearRegtemp(await extraerRegtemp({ fetchImpl })),
        Array.isArray(previoTemperaturas) && previoTemperaturas.length
          ? previoTemperaturas
          : undefined,
      ),
    ])

  const catalogoFuente = estacionesCap.ok
    ? estacionesCap.valor
    : previoEstaciones.map(fila => ({
        estacion: fila.estacion,
        provincia: fila.provincia,
        lat: fila.lat,
        lon: fila.lon,
        altitud: fila.altitud,
        numero: fila.numero,
        oaci: fila.oaci,
      }))

  if (!catalogoFuente.length) {
    throw new Error('Clima: no hay catálogo de estaciones para enriquecer')
  }

  const estaciones = estacionesCap.ok
    ? construirCatalogoPublico(catalogoFuente)
    : previoEstaciones
  escribirRuta(RUTA_ESTACIONES, estaciones, true)

  const estadoTiempo = estadoCap.ok
    ? construirEstadoTiempo(estadoCap.valor, catalogoFuente)
    : previoEstado
  if (!estadoTiempo.length) {
    throw new Error('Clima: el estado del tiempo quedó vacío')
  }
  escribirRuta(RUTA_ESTADO, estadoTiempo, true)

  const pronostico = pronosticoCap.ok
    ? construirPronostico(pronosticoCap.valor, catalogoFuente)
    : previoPronostico
  if (!pronostico.length) {
    throw new Error('Clima: el pronóstico quedó vacío')
  }
  escribirRuta(RUTA_PRONOSTICO, pronostico, true)

  let temperaturas = previoTemperaturas
  if (regtempCap.ok) {
    temperaturas = fusionarTemperaturas(
      Array.isArray(previoTemperaturas) ? previoTemperaturas : [],
      regtempCap.valor,
      catalogoFuente,
    )
  } else if (!Array.isArray(previoTemperaturas) || !previoTemperaturas.length) {
    throw new Error('Clima: no hay registro de temperaturas')
  }
  escribirRuta(RUTA_TEMPERATURAS, temperaturas, true)

  const cobertura = coberturaTemperaturas(temperaturas)
  const observacion = estadoTiempo[0]
  const meta = {
    fuente: FUENTE,
    fuenteUrl: FUENTE_URL,
    actualizado: fecha,
    hora,
    frecuencia: FRECUENCIA,
    unidades: UNIDADES,
    observacionFecha: observacion?.fecha || null,
    observacionHora: observacion?.hora || null,
    estaciones: estaciones.length,
    estadoTiempo: estadoTiempo.length,
    pronosticoEstaciones: pronostico.length,
    temperaturasDesde: cobertura.desde,
    temperaturasHasta: cobertura.hasta,
    temperaturasFilas: cobertura.filas,
    recursos: RECURSOS,
    fuentes: {
      estadoTiempo: URL_ESTADO_TIEMPO,
      pronostico: URL_PRONOSTICO,
      estaciones: URL_ESTACIONES,
      temperaturas: URL_REGTEMP,
    },
    notas: NOTAS_META,
  }
  escribirRuta(RUTA_INDICE, meta, true)
  escribirRuta(RUTA_META, meta, true)

  console.log(
    `Clima: ${estadoTiempo.length} observaciones, ${pronostico.length} pronósticos, ${estaciones.length} estaciones, temperaturas ${cobertura.desde} .. ${cobertura.hasta} (${cobertura.filas} filas)`,
  )

  return { estadoTiempo, pronostico, estaciones, temperaturas, meta }
}
