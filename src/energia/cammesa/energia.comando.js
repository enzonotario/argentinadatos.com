import fs from 'node:fs'
import path from 'node:path'
import {
  DIAS_RECIENTES,
  ARCHIVO_RAW_DEMANDA_BACKFILL,
  DIR_RAW_GENERACION,
  FRECUENCIA,
  FUENTE,
  FUENTE_URL,
  API_DOCS_URL,
  IDS_GENERACION,
  LIMITE_ARCHIVO_BYTES,
  NOTAS_META,
  UNIDAD_DEMANDA,
  UNIDAD_ENERGIA,
  UNIDAD_TEMPERATURA,
} from '@/energia/cammesa/catalogo.js'
import {
  encontrarFechaMasAntigua,
  extraerDemandas,
  extraerGeneracionesHoy,
  extraerRegiones,
} from '@/energia/cammesa/extraccion/extraerCammesa.js'
import {
  agregarDemandaDia,
  agregarGeneracionDia,
  construirCatalogoPublico,
  deduplicarRegiones,
  fechasFaltantes,
  fusionarPuntosGeneracion,
  regionesDemandaPrincipal,
  upsertFilas,
} from '@/energia/cammesa/normalizacion/construirEnergia.js'
import {
  hoyArgentina,
  listarFechas,
  sumarDias,
} from '@/energia/cammesa/normalizacion/fechas.js'
import { escribirRuta, existeRuta, leerRuta } from '@/utils/rutas.js'

const RUTA_ENERGIA = '/energia'
const RUTA_DEMANDA = '/energia/demanda'
const RUTA_GENERACION = '/energia/generacion'
const RUTA_REGIONES = '/energia/regiones'
const RUTA_META = '/energia/meta'

function leerSerie(ruta) {
  if (!existeRuta(ruta)) return []
  const datos = leerRuta(ruta)
  return Array.isArray(datos) ? datos : []
}

function leerCrudoGeneracion(fecha) {
  const archivo = path.join(DIR_RAW_GENERACION, `${fecha}.json`)
  if (!fs.existsSync(archivo)) return { fecha, regiones: {} }
  try {
    const payload = JSON.parse(fs.readFileSync(archivo, 'utf8'))
    return {
      fecha,
      regiones:
        payload?.regiones && typeof payload.regiones === 'object'
          ? payload.regiones
          : {},
    }
  } catch {
    return { fecha, regiones: {} }
  }
}

/** Raw intraday files are only needed to merge the current day; daily aggregates persist in the series. */
const DIAS_RETENCION_CRUDO = 3

function borrarCrudosViejos(hoy) {
  if (!fs.existsSync(DIR_RAW_GENERACION)) return
  const corte = new Date(`${hoy}T00:00:00Z`)
  corte.setUTCDate(corte.getUTCDate() - DIAS_RETENCION_CRUDO)
  const limite = corte.toISOString().slice(0, 10)
  for (const nombre of fs.readdirSync(DIR_RAW_GENERACION)) {
    const fecha = nombre.replace(/\.json$/, '')
    if (/^\d{4}-\d{2}-\d{2}$/.test(fecha) && fecha < limite) {
      fs.unlinkSync(path.join(DIR_RAW_GENERACION, nombre))
    }
  }
}

function escribirCrudoGeneracion(fecha, regiones) {
  fs.mkdirSync(DIR_RAW_GENERACION, { recursive: true })
  fs.writeFileSync(
    path.join(DIR_RAW_GENERACION, `${fecha}.json`),
    JSON.stringify({ fecha, regiones }),
  )
}

function leerBackfillDemanda() {
  if (!fs.existsSync(ARCHIVO_RAW_DEMANDA_BACKFILL)) return {}
  try {
    const payload = JSON.parse(
      fs.readFileSync(ARCHIVO_RAW_DEMANDA_BACKFILL, 'utf8'),
    )
    return payload && typeof payload === 'object' ? payload : {}
  } catch {
    return {}
  }
}

function escribirBackfillDemanda(progreso) {
  fs.mkdirSync(path.dirname(ARCHIVO_RAW_DEMANDA_BACKFILL), { recursive: true })
  fs.writeFileSync(ARCHIVO_RAW_DEMANDA_BACKFILL, JSON.stringify(progreso))
}

function borrarBackfillDemanda() {
  if (fs.existsSync(ARCHIVO_RAW_DEMANDA_BACKFILL)) {
    fs.unlinkSync(ARCHIVO_RAW_DEMANDA_BACKFILL)
  }
}

function bytesJson(valor) {
  return Buffer.byteLength(JSON.stringify(valor), 'utf8')
}

function escribirDemanda(serie, regiones) {
  const minificado = JSON.stringify(serie)
  if (Buffer.byteLength(minificado, 'utf8') <= LIMITE_ARCHIVO_BYTES) {
    escribirRuta(RUTA_DEMANDA, serie, true)
    return { dividido: false }
  }

  const principales = new Set(regionesDemandaPrincipal(regiones).map(r => r.id))
  const resumen = serie.filter(fila => principales.has(fila.region))
  escribirRuta(RUTA_DEMANDA, resumen, true)

  const porRegion = new Map()
  for (const fila of serie) {
    if (!porRegion.has(fila.region)) porRegion.set(fila.region, [])
    porRegion.get(fila.region).push(fila)
  }

  for (const region of regiones) {
    escribirRuta(
      `${RUTA_DEMANDA}/${region.slug}`,
      porRegion.get(region.id) || [],
      true,
    )
  }

  return { dividido: true }
}

function rango(serie, campoFecha = 'fecha') {
  if (!serie.length) return { desde: null, hasta: null }
  const fechas = serie
    .map(fila => fila[campoFecha])
    .filter(Boolean)
    .sort()
  return { desde: fechas[0], hasta: fechas[fechas.length - 1] }
}

/**
 * @param {{
 *   fetchImpl?: typeof fetch,
 *   ahora?: Date,
 *   forzarBackfill?: boolean,
 * }} [opciones]
 */
export default async function energiaComando({
  fetchImpl = fetch,
  ahora = new Date(),
  forzarBackfill = process.argv.includes('--backfill'),
} = {}) {
  const hoy = hoyArgentina(ahora)
  const ayer = sumarDias(hoy, -1)

  const regiones = deduplicarRegiones(await extraerRegiones({ fetchImpl }))
  const catalogo = construirCatalogoPublico(regiones)
  const porId = new Map(regiones.map(region => [region.id, region]))

  escribirRuta(RUTA_REGIONES, catalogo, true)

  const demandaPrincipal = leerSerie(RUTA_DEMANDA)
  const demandaPorSlug = []
  for (const region of regiones) {
    if (existeRuta(`${RUTA_DEMANDA}/${region.slug}`)) {
      demandaPorSlug.push(...leerSerie(`${RUTA_DEMANDA}/${region.slug}`))
    }
  }
  const demandaPrevia = demandaPorSlug.length
    ? upsertFilas(demandaPrincipal, demandaPorSlug)
    : demandaPrincipal

  const idsDemanda = regiones.map(region => region.id)
  let fechasDemanda

  if (!demandaPrevia.length || forzarBackfill) {
    const desde = await encontrarFechaMasAntigua({ fetchImpl, hasta: hoy })
    if (!desde) {
      throw new Error('CAMMESA no publicó demanda para hoy ni ayer')
    }
    fechasDemanda = listarFechas(desde, hoy)
    console.log(
      `Energía: backfill de demanda ${desde} .. ${hoy} (${fechasDemanda.length} días, ${idsDemanda.length} regiones)`,
    )
  } else {
    const recientes = listarFechas(sumarDias(hoy, -(DIAS_RECIENTES - 1)), hoy)
    const faltantes = fechasFaltantes(demandaPrevia, idsDemanda, recientes)
    fechasDemanda = [...new Set([ayer, hoy, ...faltantes])].sort()
    console.log(
      `Energía: demanda incremental ${fechasDemanda.join(', ')} (${idsDemanda.length} regiones)`,
    )
  }

  const esBackfill = !demandaPrevia.length || forzarBackfill
  const progreso = esBackfill ? leerBackfillDemanda() : {}
  const pedidos = []
  for (const fecha of fechasDemanda) {
    for (const idRegion of idsDemanda) {
      const clave = `${fecha}|${idRegion}`
      if (esBackfill && Object.prototype.hasOwnProperty.call(progreso, clave)) {
        continue
      }
      pedidos.push({ fecha, idRegion })
    }
  }

  if (esBackfill && Object.keys(progreso).length) {
    console.log(
      `Energía: reanudando backfill con ${Object.keys(progreso).length} pares ya descargados`,
    )
  }

  let pendientesDesdeUltimoGuardado = 0
  const descargas = await extraerDemandas(pedidos, {
    fetchImpl,
    onPunto: esBackfill
      ? ({ fecha, idRegion, puntos }) => {
          const region = porId.get(idRegion)
          const fila = region
            ? agregarDemandaDia(puntos, { fecha, region })
            : null
          progreso[`${fecha}|${idRegion}`] = fila
          pendientesDesdeUltimoGuardado += 1
          if (pendientesDesdeUltimoGuardado >= 25) {
            escribirBackfillDemanda(progreso)
            pendientesDesdeUltimoGuardado = 0
          }
        }
      : null,
    onProgreso: ({ hechos, total, fecha, idRegion, muestras }) => {
      if (hechos === total || hechos % 50 === 0) {
        console.log(
          `  demanda ${hechos}/${total} ${fecha} región ${idRegion} (${muestras} muestras)`,
        )
      }
    },
  })

  const demandaNueva = []
  for (const clave of Object.keys(progreso)) {
    if (progreso[clave]) demandaNueva.push(progreso[clave])
  }

  if (!esBackfill) {
    for (const descarga of descargas) {
      const region = porId.get(descarga.idRegion)
      if (!region) continue
      const fila = agregarDemandaDia(descarga.puntos, {
        fecha: descarga.fecha,
        region,
      })
      if (fila) demandaNueva.push(fila)
    }
  }

  if (esBackfill) escribirBackfillDemanda(progreso)

  const demanda = upsertFilas(demandaPrevia, demandaNueva)
  const escritoDemanda = escribirDemanda(demanda, regiones)
  if (esBackfill) borrarBackfillDemanda()

  const generacionesHoy = await extraerGeneracionesHoy(IDS_GENERACION, {
    fetchImpl,
  })
  const crudo = leerCrudoGeneracion(hoy)
  const generacionNueva = []

  for (const descarga of generacionesHoy) {
    const clave = String(descarga.idRegion)
    crudo.regiones[clave] = fusionarPuntosGeneracion(
      crudo.regiones[clave] || [],
      descarga.puntos,
    )
    const region = porId.get(descarga.idRegion)
    if (!region) continue
    const fila = agregarGeneracionDia(crudo.regiones[clave], {
      fecha: hoy,
      region,
    })
    if (fila) generacionNueva.push(fila)
  }

  escribirCrudoGeneracion(hoy, crudo.regiones)
  borrarCrudosViejos(hoy)

  const generacion = upsertFilas(leerSerie(RUTA_GENERACION), generacionNueva)
  escribirRuta(RUTA_GENERACION, generacion, true)

  const coberturaDemanda = rango(demanda)
  const coberturaGeneracion = rango(generacion)
  const meta = {
    fuente: FUENTE,
    fuenteUrl: FUENTE_URL,
    documentacionApi: API_DOCS_URL,
    actualizado: hoy,
    frecuencia: FRECUENCIA,
    unidades: {
      demanda: UNIDAD_DEMANDA,
      energia: UNIDAD_ENERGIA,
      temperatura: UNIDAD_TEMPERATURA,
      potencia: UNIDAD_DEMANDA,
      participacion: '%',
    },
    demandaDesde: coberturaDemanda.desde,
    demandaHasta: coberturaDemanda.hasta,
    generacionDesde: coberturaGeneracion.desde,
    generacionHasta: coberturaGeneracion.hasta,
    regiones: catalogo.length,
    demandaPrincipal: IDS_GENERACION,
    demandaDividida: escritoDemanda.dividido,
    notas: NOTAS_META,
  }

  escribirRuta(RUTA_META, meta, true)
  escribirRuta(RUTA_ENERGIA, meta, true)

  const sadiHoy = demanda.find(
    fila =>
      fila.fecha === (demanda.some(f => f.fecha === ayer) ? ayer : hoy) &&
      fila.region === 1002,
  )
  const genSadi = generacion.find(
    fila => fila.fecha === hoy && fila.region === 1002,
  )

  console.log(
    `Energía: ${demanda.length} filas de demanda, ${generacion.length} de generación, ${catalogo.length} regiones`,
  )
  console.log(`Cobertura demanda: ${meta.demandaDesde} .. ${meta.demandaHasta}`)
  console.log(
    `Cobertura generación: ${meta.generacionDesde} .. ${meta.generacionHasta}`,
  )
  if (sadiHoy) {
    console.log(
      `SADI demanda ${sadiHoy.fecha}: max ${sadiHoy.demandaMaxima} MW a las ${sadiHoy.horaDemandaMaxima}, media ${sadiHoy.demandaMedia} MW, ${sadiHoy.energia} GWh`,
    )
  }
  if (genSadi) {
    console.log(
      `SADI generación ${genSadi.fecha}: ${genSadi.total} GWh, muestras ${genSadi.muestras}, completo ${genSadi.completo}`,
    )
  }
  console.log(
    `Tamaño demanda minificado: ${bytesJson(escritoDemanda.dividido ? leerSerie(RUTA_DEMANDA) : demanda)} bytes`,
  )

  return { demanda, generacion, regiones: catalogo, meta }
}
