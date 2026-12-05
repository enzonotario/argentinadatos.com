import axios from 'axios'
import pdf from 'pdf-parse/lib/pdf-parse.js'
import { porcentajeADecimal } from '@/finanzas/compartido/utils/tasas.js'
import { logGrupo, logError, logMensaje } from '@/log.js'

/** Tarifario oficial de plazos fijos (CDN Webflow). */
export const URL_BANCO_DEL_SOL_PLAZO_FIJO_PDF =
  'https://cdn.prod.website-files.com/69133e8918ffcd96da9873de/6a885aa90389b38f3bebc06c_2026.08.21_Tarifario-Web_PF.v1-1.pdf'

export const URL_BANCO_DEL_SOL =
  'https://www.bancodelsol.com/'

const log = logGrupo({
  fuente: 'extraerBancoDelSolPlazoFijo',
  tipo: 'plazoFijo',
})

/**
 * @param {string} texto
 * @returns {number|null}
 */
function parsearPorcentaje(texto) {
  if (texto == null || texto === '') return null
  return porcentajeADecimal(String(texto).replace(',', '.').replace('%', ''))
}

/**
 * Extrae filas "N días TNA% TEA%" (tolera saltos de línea del PDF).
 * @param {string} bloque
 * @returns {Array<{ plazoMinDias: number, plazoMaxDias: number, tna: number, tea: number|null }>}
 */
export function parsearFilasPlazoTnaTeaBancoDelSol(bloque) {
  if (!bloque) return []

  /** @type {Array<{ plazoMinDias: number, plazoMaxDias: number, tna: number, tea: number|null }>} */
  const filas = []
  const regex =
    /(\d+)\s*d[ií]as\s*([\d]+(?:[.,]\d+)?)\s*%\s*([\d]+(?:[.,]\d+)?)\s*%/gi
  let match

  while ((match = regex.exec(bloque)) !== null) {
    const plazo = Number.parseInt(match[1], 10)
    const tna = parsearPorcentaje(match[2])
    const tea = parsearPorcentaje(match[3])
    if (Number.isNaN(plazo) || tna == null) continue

    filas.push({
      plazoMinDias: plazo,
      plazoMaxDias: plazo,
      tna,
      tea,
    })
  }

  return filas
}

/**
 * Bloque de individuos: desde la app móvil hasta empresas (si aparece).
 * @param {string} textoPdf
 */
function bloqueIndividuos(textoPdf) {
  const texto = String(textoPdf)
  const inicioApp = texto.search(/aplicaci[oó]n\s+m[oó]vil/i)
  const inicio = inicioApp >= 0 ? inicioApp : 0
  const resto = texto.slice(inicio)
  // Cortar en la primera mención de Banca Empresas posterior a las tablas.
  const fin = resto.search(/\n\s*Banca\s+Empresas/i)
  return fin > 0 ? resto.slice(0, fin) : resto
}

/**
 * Tasas ARS tradicionales (App / otros canales) — dedupe por plazo.
 * @param {string} textoPdf
 */
export function parsearBancoDelSolPlazoFijoTradicionalPesos(textoPdf) {
  const individuos = bloqueIndividuos(textoPdf)
  const hastaUva =
    individuos.split(/Plazo\s+Fijo\s+UVA\s+Precancelable/i)[0] ?? individuos

  // Pesos típicos (> 5%); dólares del mismo PDF quedan afuera.
  const filas = parsearFilasPlazoTnaTeaBancoDelSol(hastaUva).filter(
    fila => fila.tna > 0.05,
  )

  /** @type {Map<number, typeof filas[0]>} */
  const porPlazo = new Map()
  for (const fila of filas) {
    if (!porPlazo.has(fila.plazoMinDias)) {
      porPlazo.set(fila.plazoMinDias, fila)
    }
  }

  return [...porPlazo.values()].sort((a, b) => a.plazoMinDias - b.plazoMinDias)
}

/**
 * Tasas USD tradicionales Banca Individuos (App) — sin empresas.
 * @param {string} textoPdf
 */
export function parsearBancoDelSolPlazoFijoTradicionalDolares(textoPdf) {
  const individuos = bloqueIndividuos(textoPdf)
  const hastaCorte =
    individuos.split(
      /creados desde otros canales|Plazo\s+Fijo\s+UVA\s+Precancelable/i,
    )[0] ?? individuos
  const idxDolares = hastaCorte.search(/en\s+D[oó]lares/i)
  const bloque =
    idxDolares >= 0 ? hastaCorte.slice(idxDolares) : hastaCorte

  // USD del tarifario individuos (~1–3%); excluye pesos (>5%) y ruido.
  const filas = parsearFilasPlazoTnaTeaBancoDelSol(bloque).filter(
    fila => fila.tna > 0 && fila.tna <= 0.05,
  )

  /** @type {Map<number, typeof filas[0]>} */
  const porPlazo = new Map()
  for (const fila of filas) {
    if (!porPlazo.has(fila.plazoMinDias)) {
      porPlazo.set(fila.plazoMinDias, fila)
    }
  }

  return [...porPlazo.values()].sort((a, b) => a.plazoMinDias - b.plazoMinDias)
}

/**
 * Fila para /plazoFijoUsd (Banca Individuos).
 * @param {string} textoPdf
 */
export function mapearBancoDelSolPlazoFijoUsd(textoPdf) {
  const tramos = parsearBancoDelSolPlazoFijoTradicionalDolares(textoPdf)
  if (!tramos.length) return null

  const tasas = tramos.map(fila => ({
    montoMinimo: null,
    montoMaximo: null,
    plazoMinDias: fila.plazoMinDias,
    plazoMaxDias: fila.plazoMaxDias,
    tna: fila.tna,
    tea: fila.tea,
    etiqueta: 'App',
  }))
  const tna30 = tasas.find(tramo => tramo.plazoMinDias === 30)?.tna ?? null
  const tea30 = tasas.find(tramo => tramo.plazoMinDias === 30)?.tea ?? null

  return {
    entidad: 'BANCO DEL SOL S.A.',
    nombreComercial: 'Banco del Sol',
    logo: 'https://api.argentinadatos.com/static/logos/banco-del-sol.svg',
    moneda: 'USD',
    canal: 'App',
    enlace: URL_BANCO_DEL_SOL,
    condiciones:
      'Plazo fijo tradicional en dólares — Banca Individuos (App). Tarifario oficial Banco del Sol. Orientativo; consultar vigencia al operar.',
    condicionesCorto: 'App',
    tna: tna30,
    tea: tea30,
    tasas,
  }
}

/**
 * @param {string} textoPdf
 */
export function parsearBancoDelSolUvaPrecancelable(textoPdf) {
  const texto = String(textoPdf)
  const matchSeccion = texto.match(
    /Plazo\s+Fijo\s+UVA\s+Precancelable([\s\S]*?)(?:Tasa\s+fija\s+de\s+precancelaci[oó]n|$)/i,
  )
  const bloque = matchSeccion?.[1] ?? ''
  const filas = parsearFilasPlazoTnaTeaBancoDelSol(bloque).filter(
    fila => fila.tna <= 0.05,
  )

  const precancelMatch = texto.match(
    /Tasa\s+fija\s+de\s+precancelaci[oó]n:\s*([\d]+(?:[.,]\d+)?)\s*%\s*TNA/i,
  )
  const tnaPrecancelacion = precancelMatch
    ? parsearPorcentaje(precancelMatch[1])
    : null

  /** @type {Map<number, (typeof filas)[0]>} */
  const porPlazo = new Map()
  for (const fila of filas) {
    if (!porPlazo.has(fila.plazoMinDias)) {
      porPlazo.set(fila.plazoMinDias, fila)
    }
  }

  return {
    tramos: [...porPlazo.values()].sort((a, b) => a.plazoMinDias - b.plazoMinDias),
    tnaPrecancelacion,
  }
}

/**
 * @param {string} textoPdf
 */
export function parsearBancoDelSolPlazoFijoPdf(textoPdf) {
  const tradicional = parsearBancoDelSolPlazoFijoTradicionalPesos(textoPdf)
  if (!tradicional.length) return null

  const tasas = tradicional.map(fila => ({
    montoMinimo: null,
    montoMaximo: null,
    plazoMinDias: fila.plazoMinDias,
    plazoMaxDias: fila.plazoMaxDias,
    tna: fila.tna,
    etiqueta: 'App',
  }))

  const tna30 = tasas.find(tramo => tramo.plazoMinDias === 30)?.tna ?? null
  const uva = parsearBancoDelSolUvaPrecancelable(textoPdf)

  return {
    tasas,
    tna30,
    uvaPrecancelable: uva,
    condiciones:
      'Tasas Banca Individuos (App / otros canales) del tarifario oficial de Banco del Sol. Orientativas; consultar vigencia al operar.',
    condicionesCorto: 'App / otros canales',
    enlace: URL_BANCO_DEL_SOL,
    pdf: URL_BANCO_DEL_SOL_PLAZO_FIJO_PDF,
  }
}

/**
 * @param {Array<object>} items
 * @param {{ tasas: Array<object>, tna30?: number|null, condiciones?: string, condicionesCorto?: string, enlace?: string }|null} detalle
 */
export function enriquecerPlazoFijoConBancoDelSol(items, detalle) {
  if (!detalle?.tasas?.length) {
    return items
  }

  return items.map(item => {
    const entidad = item.entidad?.toUpperCase() ?? ''
    if (!entidad.includes('DEL SOL') && !entidad.includes('BANCO DEL SOL')) {
      return item
    }

    return {
      ...item,
      tasas: detalle.tasas,
      condiciones: detalle.condiciones ?? item.condiciones,
      condicionesCorto: detalle.condicionesCorto ?? item.condicionesCorto,
      enlace: detalle.enlace ?? item.enlace,
      ...(detalle.tna30 != null
        ? { tnaClientes: detalle.tna30, tnaNoClientes: detalle.tna30 }
        : {}),
    }
  })
}

/**
 * Filas para /plazoFijoPrecancelable (un registro por plazo UVA).
 * @param {{ tramos: Array<{ plazoMinDias: number, tna: number, tea: number|null }>, tnaPrecancelacion: number|null }} uva
 */
export function mapearBancoDelSolUvaPrecancelable(uva) {
  if (!uva?.tramos?.length) return []

  return uva.tramos.map(tramo => ({
    id: `banco-del-sol-${tramo.plazoMinDias}`,
    entidad: 'Banco del Sol',
    logo: 'https://api.argentinadatos.com/static/logos/banco-del-sol.svg',
    enlace: URL_BANCO_DEL_SOL_PLAZO_FIJO_PDF,
    canal: 'App Banco del Sol',
    moneda: 'ARS',
    plazoMinDias: tramo.plazoMinDias,
    plazoMaxDias: tramo.plazoMinDias,
    plazoPrecancelacionDias: null,
    avisoPrecancelacionDias: null,
    montoMinimo: null,
    montoMaximo: null,
    modalidad: null,
    tna: tramo.tna,
    tea: tramo.tea,
    tnaPrecancelacion: uva.tnaPrecancelacion,
    teaPrecancelacion: null,
  }))
}

export async function extraerBancoDelSolPlazoFijo() {
  try {
    const respuesta = await axios.get(URL_BANCO_DEL_SOL_PLAZO_FIJO_PDF, {
      responseType: 'arraybuffer',
      timeout: 30000,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; ArgentinaDatos/1.0; +https://argentinadatos.com)',
        Accept: 'application/pdf,*/*',
      },
    })

    const parsed = await pdf(Buffer.from(respuesta.data))
    const detalle = parsearBancoDelSolPlazoFijoPdf(parsed.text || '')
    if (!detalle) {
      logMensaje(log, 'No se parsearon tasas de Banco del Sol')
      return null
    }

    logMensaje(log, 'Tasas Banco del Sol extraídas', {
      tramos: detalle.tasas.length,
      tna30: detalle.tna30,
      uvaTramos: detalle.uvaPrecancelable?.tramos?.length ?? 0,
    })

    return detalle
  } catch (error) {
    logError(log, error)
    return null
  }
}

export async function extraerBancoDelSolUvaPrecancelable() {
  const detalle = await extraerBancoDelSolPlazoFijo()
  if (!detalle?.uvaPrecancelable) return []
  return mapearBancoDelSolUvaPrecancelable(detalle.uvaPrecancelable)
}

export async function extraerBancoDelSolPlazoFijoUsd() {
  try {
    const respuesta = await axios.get(URL_BANCO_DEL_SOL_PLAZO_FIJO_PDF, {
      responseType: 'arraybuffer',
      timeout: 30000,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; ArgentinaDatos/1.0; +https://argentinadatos.com)',
        Accept: 'application/pdf,*/*',
      },
    })

    const parsed = await pdf(Buffer.from(respuesta.data))
    const item = mapearBancoDelSolPlazoFijoUsd(parsed.text || '')
    if (!item) {
      logMensaje(log, 'No se parsearon tasas USD de Banco del Sol')
      return null
    }

    logMensaje(log, 'Tasas Banco del Sol USD extraídas', {
      tramos: item.tasas.length,
      tna30: item.tna,
    })

    return item
  } catch (error) {
    logError(log, error)
    return null
  }
}
