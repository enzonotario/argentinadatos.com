function _nullishCoalesce(lhs, rhsFn) {
  if (lhs != null) {
    return lhs
  } else {
    return rhsFn()
  }
}

import { scrapeWithFirecrawl } from '@/shared/extraction/firecrawl/scrapeWithFirecrawl.js'
import {
  contarSolicitudesDocta,
  doctaGet,
  tieneCredencialesDocta,
} from '@/shared/extraction/docta/doctaClient.js'
import { leerRuta } from '@/utils/rutas.js'
import { logMensaje, logError, logGrupo } from '@/log.js'

export const DOCTA_LETRAS_URL =
  'https://app.docta.com.ar/dashboard/bonos/general/soberanos/fixed-rate'

export const DATA912_NOTES_URL = 'https://data912.com/live/arg_notes'
export const DATA912_BONDS_URL = 'https://data912.com/live/arg_bonds'

/** Docta `/bonds/compare` accepts between 2 and 20 tickers per request. */
const DOCTA_COMPARE_MAX_TICKERS = 20

const FUENTE_DOCTA_API = 'docta-api+data912'
const FUENTE_FIRECRAWL = 'firecrawl-docta'

function parseNumeroFlexible(valor) {
  if (valor === null || valor === undefined) return null

  if (typeof valor === 'number' && !isNaN(valor)) return valor

  let s = String(valor)
    .trim()
    .replace(/\$/g, '')
    .replace(/ARS/gi, '')
    .replace(/\s/g, '')

  if (!s || s === '--' || s === '-' || s === '—') return null

  if (s.includes(',') && s.includes('.')) {
    s = s.replace(/\./g, '').replace(',', '.')
  } else if (s.includes(',')) {
    s = s.replace(',', '.')
  }

  const n = parseFloat(s)

  return !isNaN(n) ? n : null
}

/** DD/MM/YYYY o DD-MM-YYYY → yyyy-MM-dd */
function vencimientoDmaAIso(dma) {
  if (!dma || typeof dma !== 'string') return null

  const partes = dma
    .trim()
    .split(/[\/\-]/)
    .map(p => p.trim())

  if (partes.length !== 3) return null

  const dd = parseInt(partes[0])
  const mm = parseInt(partes[1])
  const yyyy = parseInt(partes[2])

  if (isNaN(dd) || isNaN(mm) || isNaN(yyyy)) return null

  return `${yyyy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`
}

/** Instante en UTC (offset 0), ISO 8601 con sufijo `Z` (equiv. `Date#toISOString()`). */
function fechaActualizacionUtc0() {
  return new Date().toISOString()
}

function limpiarTicker(raw) {
  let s = String(_nullishCoalesce(raw, () => ''))
    .trim()
    .toUpperCase()

  s = s
    .replace(/\s*-\s*24HS$/i, '')
    .replace(/\s+24HS$/i, '')
    .trim()
  return s
}

function limpiarIsin(raw) {
  if (raw === null || raw === undefined) return null

  const s = String(raw).trim().toUpperCase()

  if (!s || s === '--' || s === '-' || s === '—') return null

  return s
}

function limpiarMonedaCupon(raw) {
  if (raw === null || raw === undefined) return null

  const s = String(raw).trim().toUpperCase()

  if (!s || s === '--' || s === '-' || s === '—') return null

  return s
}

function redondear2(n) {
  return Math.round(n * 100) / 100
}

function opcionalNumero(raw) {
  if (raw === null || raw === undefined) return null

  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null

  return parseNumeroFlexible(raw)
}

/** Tabla Soberanos tasa fija (LECAP/BONCAP) en Docta (Firecrawl JSON extract → filas del endpoint). */
async function extraerFilasLetrasDocta(log) {
  const configuracion = {
    url: DOCTA_LETRAS_URL,
    prompt: `Estás en la página de cotización de LECAPs / bonos soberanos a tasa fija de Docta.
Extraé **todas las filas visibles** de la tabla principal (no solo las primeras), con **todas** las columnas disponibles.

Columnas / reglas:
- ticker: código del instrumento (ej. S15S6, TTS26, T30A7). Sin texto extra tipo "24hs" ni "- 24hs".
- precioArs: precio cotización en ARS (ej. 106.74 para "ARS 106,74").
- cierreArs: precio de cierre en ARS (columna Cierre).
- variacionPorcentaje: columna Var. sin símbolo % (ej. 0.06 para "+0,06%" o -0.05 para "-0,05%").
- volumenNominal: columna Volumen (nominales), número sin separadores de miles.
- volumenEfectivoArs: columna Volumen Efectivo en ARS, número sin separadores de miles.
- tnaPorcentaje: TNA sin símbolo %.
- teaPorcentaje: TEA sin símbolo %.
- temPorcentaje: TEM sin símbolo %.
- diasAlVencimiento: entero de D. al Vto.
- vencimientoDma: fecha exactamente DD/MM/YYYY de la columna Vto.
- paridadPorcentaje: Paridad sin símbolo %.
- monedaCupon: columna M. de Cupón (ej. "ARS"); si es "--", omití.
- isin: columna Código ISIN (ej. "AR0227219554"); si es "--" o vacío, omití.`,
    schema: {
      letras: {
        type: 'array',
        description: 'Filas de la grilla soberanos tasa fija (LECAP/BONCAP)',
        items: {
          type: 'object',
          properties: {
            ticker: {
              type: 'string',
              description: 'Código del instrumento',
            },
            precioArs: {
              type: 'number',
              description: 'Precio cotización en ARS (decimal)',
            },
            cierreArs: {
              type: 'number',
              description: 'Precio de cierre en ARS (decimal)',
            },
            variacionPorcentaje: {
              type: 'number',
              description: 'Variación diaria en % sin signo',
            },
            volumenNominal: {
              type: 'number',
              description: 'Volumen nominal',
            },
            volumenEfectivoArs: {
              type: 'number',
              description: 'Volumen efectivo en ARS',
            },
            tnaPorcentaje: {
              type: 'number',
              description: 'TNA en % sin signo porcentaje',
            },
            teaPorcentaje: {
              type: 'number',
              description: 'TEA en % sin signo porcentaje',
            },
            temPorcentaje: {
              type: 'number',
              description: 'TEM en % sin signo porcentaje',
            },
            diasAlVencimiento: {
              type: 'number',
              description: 'Días al vencimiento',
            },
            vencimientoDma: {
              type: 'string',
              description: 'Vencimiento DD/MM/AAAA',
            },
            paridadPorcentaje: {
              type: 'number',
              description: 'Paridad en % sin signo',
            },
            monedaCupon: {
              type: 'string',
              description: 'Moneda de cupón (ej. ARS)',
            },
            isin: {
              type: 'string',
              description: 'Código ISIN',
            },
          },
          required: [
            'ticker',
            'precioArs',
            'tnaPorcentaje',
            'teaPorcentaje',
            'temPorcentaje',
            'vencimientoDma',
          ],
        },
      },
    },
    required: ['letras'],
  }

  logMensaje(log, 'Firecrawl: Docta soberanos tasa fija', {
    url: DOCTA_LETRAS_URL,
  })

  const datos = await scrapeWithFirecrawl(log, configuracion)

  if (!datos || !Array.isArray(datos.letras)) {
    throw new Error('Firecrawl Docta: respuesta sin array letras')
  }

  const resultado = []

  for (const raw of datos.letras) {
    const symbol = limpiarTicker(raw.ticker)

    if (!symbol || symbol.length < 3) continue

    const precio = _nullishCoalesce(parseNumeroFlexible(raw.precioArs), () =>
      parseNumeroFlexible(raw.precio),
    )

    const tna = parseNumeroFlexible(raw.tnaPorcentaje)
    const tea = parseNumeroFlexible(raw.teaPorcentaje)
    const tem = parseNumeroFlexible(raw.temPorcentaje)

    if (precio === null || precio <= 0) continue

    if (tna === null || tea === null || tem === null) continue

    const maturity = vencimientoDmaAIso(raw.vencimientoDma || raw.vto || '')

    if (!maturity) continue

    const cierre = opcionalNumero(raw.cierreArs ?? raw.cierre)
    const variacion = opcionalNumero(raw.variacionPorcentaje)
    const vol = opcionalNumero(raw.volumenNominal ?? raw.volumen)
    const volEfectivo = opcionalNumero(
      raw.volumenEfectivoArs ?? raw.volumenEfectivo,
    )
    const dias = opcionalNumero(raw.diasAlVencimiento)
    const paridad = opcionalNumero(raw.paridadPorcentaje)
    const monedaCupon = limpiarMonedaCupon(raw.monedaCupon)
    const isin = limpiarIsin(raw.isin ?? raw.codigoIsin ?? raw.codigoISIN)

    const fila = {
      ticker: symbol,
      precioArs: redondear2(precio),
      tnaPorcentaje: redondear2(tna),
      teaPorcentaje: redondear2(tea),
      temPorcentaje: redondear2(tem),
      fechaVencimiento: maturity,
    }

    if (cierre !== null) fila.cierreArs = redondear2(cierre)

    if (variacion !== null) fila.variacionPorcentaje = redondear2(variacion)

    if (vol !== null) fila.volumen = vol

    if (volEfectivo !== null) fila.volumenEfectivoArs = volEfectivo

    if (dias !== null) fila.diasAlVencimiento = Math.round(dias)

    if (paridad !== null) fila.paridadPorcentaje = redondear2(paridad)

    if (monedaCupon) fila.monedaCupon = monedaCupon

    if (isin) fila.isin = isin

    resultado.push(fila)
  }

  if (resultado.length === 0) {
    throw new Error(
      'Firecrawl Docta: no quedaron filas válidas tras normalizar',
    )
  }

  resultado.sort((a, b) => a.fechaVencimiento.localeCompare(b.fechaVencimiento))

  logMensaje(log, 'Docta letras: filas normalizadas', {
    cantidad: resultado.length,
    muestra: resultado
      .slice(0, Math.min(5, resultado.length))
      .map(r => r.ticker),
  })

  return resultado
}

const MESES_TICKER = {
  E: 1,
  F: 2,
  M: 3,
  A: 4,
  Y: 5,
  J: 6,
  L: 7,
  G: 8,
  S: 9,
  O: 10,
  N: 11,
  D: 12,
}

/**
 * Maturity from LECAP/BONCAP ticker conventions: `S16F7` → 2027-02-16,
 * `T30A7` → 2027-04-30 (day + month letter + last year digit, 2020s).
 * Returns null when the ticker does not follow the convention (e.g. TY30P).
 */
export function vencimientoDesdeTicker(ticker) {
  const m = /^[ST](\d{2})([EFMAYJLGSOND])(\d)$/.exec(String(ticker || ''))

  if (!m) return null

  const dia = parseInt(m[1])
  const mes = MESES_TICKER[m[2]]
  const anio = 2020 + parseInt(m[3])

  const fecha = new Date(Date.UTC(anio, mes - 1, dia))

  if (fecha.getUTCMonth() !== mes - 1 || fecha.getUTCDate() !== dia) {
    return null
  }

  return fecha.toISOString().slice(0, 10)
}

/** Decimal rate (0.2836) → percentage rounded to 2 decimals (28.36). */
function decimalAPorcentaje(valor) {
  if (typeof valor !== 'number' || !Number.isFinite(valor)) return null

  return redondear2(valor * 100)
}

/** Splits tickers into balanced chunks that respect Docta compare limits. */
function partirEnLotes(items, maximo) {
  const cantidadLotes = Math.ceil(items.length / maximo)

  if (cantidadLotes <= 1) return [items]

  const tamanio = Math.ceil(items.length / cantidadLotes)
  const lotes = []

  for (let i = 0; i < items.length; i += tamanio) {
    lotes.push(items.slice(i, i + tamanio))
  }

  return lotes
}

/** Fixed-rate sovereign instruments (LECAP/BONCAP) listed by Docta. */
async function obtenerInstrumentosDocta() {
  const instrumentos = []
  let cursor = null

  do {
    const respuesta = await doctaGet('/api/v1/bonds/instruments', {
      sub_asset_class: 'FIXED_RATE',
      limit: 50,
      cursor,
    })

    for (const item of (respuesta && respuesta.data) || []) {
      const ticker = limpiarTicker(item.ticker)

      if (ticker) {
        instrumentos.push({ ticker, isin: limpiarIsin(item.isin) })
      }
    }

    const paginacion = (respuesta && respuesta.pagination) || {}

    cursor = paginacion.has_next ? paginacion.next_cursor : null
  } while (cursor)

  return instrumentos
}

async function obtenerMetricasDocta(tickers) {
  const metricas = new Map()

  for (const lote of partirEnLotes(tickers, DOCTA_COMPARE_MAX_TICKERS)) {
    const respuesta = await doctaGet('/api/v1/bonds/compare', {
      tickers: lote,
    })

    for (const fila of (respuesta && respuesta.rows) || []) {
      if (!fila || fila.no_data) continue

      metricas.set(limpiarTicker(fila.ticker), fila)
    }
  }

  return metricas
}

async function obtenerJsonData912(url) {
  const respuesta = await fetch(url, {
    headers: { Accept: 'application/json' },
  })

  if (!respuesta.ok) {
    throw new Error(`Data912: GET ${url} failed (HTTP ${respuesta.status})`)
  }

  const json = await respuesta.json()

  if (!Array.isArray(json)) {
    throw new Error(`Data912: GET ${url} did not return an array`)
  }

  return json
}

/** Live prices for LECAPs (arg_notes) and BONCAPs (arg_bonds), by symbol. */
async function obtenerPreciosData912() {
  const [notas, bonos] = await Promise.all([
    obtenerJsonData912(DATA912_NOTES_URL),
    obtenerJsonData912(DATA912_BONDS_URL),
  ])

  const precios = new Map()

  for (const item of [...notas, ...bonos]) {
    if (!item || !item.symbol) continue

    precios.set(limpiarTicker(item.symbol), item)
  }

  return precios
}

/** Stable per-ticker metadata from the last saved letras payload. */
function leerMetadatosPrevios() {
  const previo = leerRuta('/finanzas/letras')
  const metadatos = new Map()

  if (!previo || !Array.isArray(previo.letras)) return metadatos

  for (const fila of previo.letras) {
    if (!fila || !fila.ticker) continue

    metadatos.set(fila.ticker, {
      fechaVencimiento: fila.fechaVencimiento || null,
      isin: limpiarIsin(fila.isin),
      monedaCupon: limpiarMonedaCupon(fila.monedaCupon),
    })
  }

  return metadatos
}

/** Maturity = last payment date of the Docta cashflow (spends 1 request). */
async function vencimientoDesdeCashflowDocta(ticker) {
  const respuesta = await doctaGet(
    `/api/v1/bonds/analytics/${encodeURIComponent(ticker)}/cashflow`,
  )

  const fechas = ((respuesta && respuesta.data) || [])
    .map(p => p && p.payment_date)
    .filter(f => typeof f === 'string' && /^\d{4}-\d{2}-\d{2}/.test(f))
    .map(f => f.slice(0, 10))
    .sort()

  return fechas.length > 0 ? fechas[fechas.length - 1] : null
}

async function resolverVencimiento(log, ticker, previo) {
  if (previo && previo.fechaVencimiento) return previo.fechaVencimiento

  try {
    const desdeCashflow = await vencimientoDesdeCashflowDocta(ticker)

    if (desdeCashflow) return desdeCashflow
  } catch (error) {
    logMensaje(log, 'Docta cashflow failed, parsing ticker', {
      ticker,
      errorMessage: error.message,
    })
  }

  return vencimientoDesdeTicker(ticker)
}

/** Primary path: Docta API (rates) + Data912 (prices). */
async function extraerFilasLetrasDoctaApi(log) {
  if (!tieneCredencialesDocta()) {
    throw new Error('Docta API: missing credentials')
  }

  const instrumentos = await obtenerInstrumentosDocta()

  if (instrumentos.length === 0) {
    throw new Error('Docta API: no FIXED_RATE instruments')
  }

  const [metricas, precios] = await Promise.all([
    obtenerMetricasDocta(instrumentos.map(i => i.ticker)),
    obtenerPreciosData912(),
  ])

  const previos = leerMetadatosPrevios()
  const resultado = []

  for (const { ticker, isin: isinDocta } of instrumentos) {
    const metrica = metricas.get(ticker)
    const cotizacion = precios.get(ticker)

    if (!metrica || !cotizacion) {
      logMensaje(log, 'Docta API: ticker skipped', {
        ticker,
        sinMetricas: !metrica,
        sinPrecio: !cotizacion,
      })
      continue
    }

    const precio = opcionalNumero(cotizacion.c)
    const tna = decimalAPorcentaje(metrica.tna)
    const tea = decimalAPorcentaje(metrica.tir)
    const tem = decimalAPorcentaje(metrica.tem)

    if (precio === null || precio <= 0) continue

    if (tna === null || tea === null || tem === null) continue

    const previo = previos.get(ticker)
    const fechaVencimiento = await resolverVencimiento(log, ticker, previo)

    if (!fechaVencimiento) continue

    const fila = {
      ticker,
      precioArs: redondear2(precio),
      tnaPorcentaje: tna,
      teaPorcentaje: tea,
      temPorcentaje: tem,
      fechaVencimiento,
    }

    const variacion = opcionalNumero(cotizacion.pct_change)
    const tna360 = decimalAPorcentaje(metrica.tna_30_360)
    const duracion = opcionalNumero(metrica.duration)
    const dias = opcionalNumero(metrica.dtm)
    const isin = isinDocta || (previo && previo.isin)
    const monedaCupon = previo && previo.monedaCupon

    if (variacion !== null) fila.variacionPorcentaje = redondear2(variacion)

    if (dias !== null && dias >= 0) fila.diasAlVencimiento = Math.round(dias)

    if (tna360 !== null) fila.tna360Porcentaje = tna360

    if (duracion !== null) {
      fila.duracionAnios = Math.round(duracion * 10000) / 10000
    }

    if (monedaCupon) fila.monedaCupon = monedaCupon

    if (isin) fila.isin = isin

    resultado.push(fila)
  }

  if (resultado.length === 0) {
    throw new Error('Docta API: no valid rows after joining with Data912')
  }

  resultado.sort((a, b) => a.fechaVencimiento.localeCompare(b.fechaVencimiento))

  logMensaje(log, 'Docta API letras: filas normalizadas', {
    cantidad: resultado.length,
    solicitudesDocta: contarSolicitudesDocta(),
    muestra: resultado.slice(0, 5).map(r => r.ticker),
  })

  return resultado
}

export async function extraerLetras() {
  const log = logGrupo({
    fuente: 'extraerLetras',
    tipo: 'letras',
  })

  try {
    const letras = await extraerFilasLetrasDoctaApi(log)

    logMensaje(log, 'extraerLetras: source used', {
      fuenteDatos: FUENTE_DOCTA_API,
    })

    return {
      fechaActualizacion: fechaActualizacionUtc0(),
      letras,
    }
  } catch (error) {
    logMensaje(log, 'extraerLetras: Docta API failed, falling back', {
      errorMessage: error.message,
    })
  }

  try {
    const letras = await extraerFilasLetrasDocta(log)

    logMensaje(log, 'extraerLetras: source used', {
      fuenteDatos: FUENTE_FIRECRAWL,
    })

    return {
      fechaActualizacion: fechaActualizacionUtc0(),
      letras,
    }
  } catch (error) {
    logError(log, error)
    logMensaje(log, 'extraerLetras: falló Docta/Firecrawl', {
      errorMessage: error.message,
    })
    return {
      fechaActualizacion: fechaActualizacionUtc0(),
      letras: [],
      errorExtraccion: error.message,
    }
  }
}
