import { FUENTE_EMAE, FUENTE_EMAE_API } from '@/actividad/emae/catalogo.js'
import {
  extraerLibrosEmae,
  extraerTablasEmae,
  leerClaveIndec,
} from '@/actividad/emae/extraccion/extraerEmae.js'
import { construirEmae } from '@/actividad/emae/normalizacion/construirEmae.js'
import {
  completarFilasGeneral,
  completarFilasSectores,
  filasGeneralDesdeSeries,
  filasSectoresDesdeSeries,
  seriesGeneralFaltantes,
} from '@/actividad/emae/normalizacion/filasEmae.js'
import { escribirRuta } from '@/utils/rutas.js'

async function tablasApi({ env, fetchImpl }) {
  try {
    return await extraerTablasEmae({ env, fetchImpl })
  } catch (error) {
    return {
      omitido: false,
      general: [],
      sectores: [],
      error: error.message,
    }
  }
}

export default async function emaeComando({
  env = process.env,
  fetchImpl = fetch,
  ahora = new Date(),
} = {}) {
  const libros = await extraerLibrosEmae({ fetchImpl })
  const xlsGeneral = libros.general?.length
    ? filasGeneralDesdeSeries(libros.general)
    : []
  const xlsSectores = libros.sectores?.length
    ? filasSectoresDesdeSeries(libros.sectores)
    : []

  const faltaGeneralXls = !xlsGeneral.length
  const faltaSectoresXls = !xlsSectores.length
  const faltanSeriesXls = xlsGeneral.length
    ? seriesGeneralFaltantes(xlsGeneral).length > 0
    : false
  const token = leerClaveIndec(env)
  const necesitaApi = faltaGeneralXls || faltaSectoresXls || faltanSeriesXls

  let api = { omitido: true, general: [], sectores: [] }
  if (necesitaApi) {
    if (!token) {
      if (faltaGeneralXls || faltaSectoresXls) {
        console.log(
          'EMAE: se omite la extracción porque falló el xls y falta la variable de entorno INDEC_API_KEY',
        )
        return { omitido: true }
      }
    } else {
      api = await tablasApi({ env, fetchImpl })
    }
  }

  let filasGeneral = xlsGeneral
  let filasSectores = xlsSectores
  let fuente = FUENTE_EMAE
  const calcularMensual = Boolean(xlsGeneral.length)

  if (xlsGeneral.length && api.general.length) {
    filasGeneral = completarFilasGeneral(xlsGeneral, api.general)
  } else if (!xlsGeneral.length) {
    filasGeneral = api.general
    fuente = FUENTE_EMAE_API
  }

  if (xlsSectores.length && api.sectores.length) {
    filasSectores = completarFilasSectores(xlsSectores, api.sectores)
  } else if (!xlsSectores.length) {
    filasSectores = api.sectores
    if (!xlsGeneral.length) fuente = FUENTE_EMAE_API
  }

  if (!filasGeneral.length) {
    throw new Error('INDEC EMAE general extraction produced no rows')
  }
  if (!filasSectores.length) {
    throw new Error('INDEC EMAE sector extraction produced no rows')
  }

  const construido = construirEmae(filasGeneral, filasSectores, {
    actualizado: ahora.toISOString().slice(0, 10),
    fuente,
    variacionMensualDesdeDesest: calcularMensual,
  })

  if (!construido.general.length) {
    throw new Error('INDEC EMAE normalization produced no general rows')
  }
  if (!construido.sectores.length) {
    throw new Error('INDEC EMAE normalization produced no sector rows')
  }

  escribirRuta('/actividad/emae', construido.general, true)
  escribirRuta('/actividad/emae/sectores', construido.sectores, true)
  escribirRuta('/actividad/emae/meta', construido.meta, true)

  const ultimo = construido.general.at(-1)
  console.log(
    `EMAE: ${construido.general.length} meses, ${construido.sectores.length} filas sectoriales, último ${construido.meta.ultimoMes}`,
  )
  if (ultimo) {
    console.log(
      `EMAE ${ultimo.fecha}: original ${ultimo.original}, i.a. ${ultimo.variacionInteranual}, m/m desest. ${ultimo.variacionMensual}`,
    )
  }

  return construido
}
