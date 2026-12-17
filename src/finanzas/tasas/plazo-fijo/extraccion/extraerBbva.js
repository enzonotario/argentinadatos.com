import pdf from 'pdf-parse/lib/pdf-parse.js'
import { load } from 'cheerio'
import {
  calcularTeaDesdeTna,
  porcentajeADecimal,
} from '@/finanzas/compartido/utils/tasas.js'
import { logGrupo, logError, logMensaje } from '@/log.js'
import {
  fetchFileWithScrapiar,
  fetchHtmlWithScrapiar,
} from '@/shared/extraction/scrapiar.js'

export const URL_BBVA_PLAZO_FIJO =
  'https://www.bbva.com.ar/personas/productos/inversiones/plazos-fijos.html'

/** Respaldo si la landing no trae el link a la pizarra. */
export const URL_BBVA_PLAZO_FIJO_PDF =
  'https://www.bbva.com.ar/tablas/pizarrapf.pdf'

export const LOGO_BBVA = 'https://api.argentinadatos.com/static/logos/bbva.png'

const CONDICIONES_ARS = 'Sucursales / Canales electrónicos'
const CANAL_USD = 'Canales electrónicos'
const CANAL_UVA = 'Sucursales y canales electrónicos'

const log = logGrupo({
  fuente: 'extraerBbvaPlazoFijo',
  tipo: 'plazoFijo',
})

/** @type {Promise<{ texto: string, pdfUrl: string } | null> | null} */
let promesaDocumento = null

export function reiniciarCacheBbvaPlazoFijo() {
  promesaDocumento = null
}

/**
 * Solo https sin credenciales, puerto por defecto, host bbva.com.ar o subdominio.
 * @param {string} hostname
 */
function esHostBbva(hostname) {
  const host = String(hostname).toLowerCase()
  return host === 'bbva.com.ar' || host.endsWith('.bbva.com.ar')
}

/**
 * @param {string} href
 * @returns {string|null}
 */
function normalizarUrlPdfBbva(href) {
  try {
    const url = new URL(href, URL_BBVA_PLAZO_FIJO)
    if (url.protocol !== 'https:') return null
    if (url.username || url.password) return null
    if (url.port !== '') return null
    if (!esHostBbva(url.hostname)) return null
    return url.toString()
  } catch {
    return null
  }
}

/**
 * Resuelve el PDF de la pizarra desde la landing (href con `pizarrapf`).
 * Omite candidatos inválidos y sigue buscando; si ninguno vale, null.
 * @param {string} html
 * @returns {string|null}
 */
export function resolverUrlPdfBbvaPlazoFijo(html) {
  if (!html || typeof html !== 'string') return null

  /** @type {string[]} */
  const candidatos = []
  const $ = load(html)

  $('a[href*="pizarrapf"]').each((_, el) => {
    const href = $(el).attr('href')
    if (href) candidatos.push(href)
  })

  if (candidatos.length === 0) {
    const re = /href\s*=\s*["']([^"']*pizarrapf[^"']*)["']/gi
    let match
    while ((match = re.exec(html)) !== null) {
      candidatos.push(match[1])
    }
  }

  for (const href of candidatos) {
    const url = normalizarUrlPdfBbva(href)
    if (url) return url
  }

  return null
}

/**
 * Parte una corrida de dígitos en plazos estrictamente crecientes.
 * Si el corte no es único, no elige.
 * @param {string} token
 * @returns {number[]|null}
 */
function separarPlazosCrecientes(token) {
  if (!/^\d+$/.test(token)) return null

  /** @type {number[][]} */
  const soluciones = []

  function visitar(resto, anterior, camino) {
    if (soluciones.length > 1) return
    if (!resto) {
      if (camino.length > 0) soluciones.push(camino)
      return
    }

    for (const largo of [2, 3]) {
      if (resto.length < largo) continue

      const fragmento = resto.slice(0, largo)
      if (fragmento.startsWith('0')) continue

      const valor = Number.parseInt(fragmento, 10)
      if (valor <= anterior) continue

      visitar(resto.slice(largo), valor, [...camino, valor])
    }
  }

  visitar(token, 0, [])
  return soluciones.length === 1 ? soluciones[0] : null
}

/**
 * Plazos UVA pegados, con rangos (`180270-365` → 180 y 270-365).
 * Un guion siempre abre un rango. Si hay más de una lectura, no elige.
 * @param {string} token
 * @returns {Array<{ plazoMinDias: number, plazoMaxDias: number }>|null}
 */
function separarPlazosUva(token) {
  if (!/^[\d-]+$/.test(token) || !token.includes('-')) return null

  /** @type {Array<Array<{ plazoMinDias: number, plazoMaxDias: number }>>} */
  const soluciones = []

  function visitar(resto, camino) {
    if (soluciones.length > 1) return
    if (!resto) {
      if (camino.length > 0) soluciones.push(camino)
      return
    }
    if (!/^\d/.test(resto)) return

    for (const largoMin of [2, 3]) {
      if (resto.length <= largoMin || resto[largoMin] !== '-') continue

      const minTxt = resto.slice(0, largoMin)
      if (minTxt.startsWith('0')) continue

      for (const largoMax of [2, 3]) {
        const inicioMax = largoMin + 1
        if (resto.length < inicioMax + largoMax) continue

        const maxTxt = resto.slice(inicioMax, inicioMax + largoMax)
        if (maxTxt.startsWith('0')) continue

        const min = Number.parseInt(minTxt, 10)
        const max = Number.parseInt(maxTxt, 10)
        if (min >= max) continue

        visitar(resto.slice(inicioMax + largoMax), [
          ...camino,
          { plazoMinDias: min, plazoMaxDias: max },
        ])
      }
    }

    for (const largo of [2, 3]) {
      if (resto.length < largo || resto[largo] === '-') continue

      const fragmento = resto.slice(0, largo)
      if (fragmento.startsWith('0')) continue

      const valor = Number.parseInt(fragmento, 10)
      visitar(resto.slice(largo), [
        ...camino,
        { plazoMinDias: valor, plazoMaxDias: valor },
      ])
    }
  }

  visitar(token, [])
  return soluciones.length === 1 ? soluciones[0] : null
}

/**
 * Cada tabla empieza en su línea `Plazo (días)`. Los títulos del PDF vienen después.
 * @param {string} texto
 */
function bloquesPorPlazo(texto) {
  const lineas = texto.split(/\r?\n/)
  /** @type {Array<{ index: number, token: string }>} */
  const encabezados = []

  lineas.forEach((linea, index) => {
    const match = linea
      .trim()
      .match(/^Plazo\s*\(\s*d[ií]as\s*\)\s*(\S+)\s*$/i)
    if (!match) return
    encabezados.push({ index, token: match[1] })
  })

  return encabezados.map((encabezado, orden) => {
    const fin = encabezados[orden + 1]?.index ?? lineas.length
    return {
      token: encabezado.token,
      cuerpo: lineas.slice(encabezado.index + 1, fin),
    }
  })
}

/**
 * @param {string} texto
 * @returns {number|null}
 */
function parsearMonto(texto) {
  const limpio = String(texto).replace(/\./g, '')
  if (!/^\d+$/.test(limpio)) return null
  return Number.parseInt(limpio, 10)
}

/**
 * BBVA rotula "a partir de USD 99.999" justo antes de "a partir de USD 100.000".
 * Un importe que termina en 999 es un tope, no un mínimo.
 * @param {number} monto
 * @param {string} etiqueta
 */
function esTope(monto, etiqueta) {
  if (monto % 1000 === 999) return true
  return /^hasta/i.test(etiqueta)
}

/**
 * El borde que la fila no publica sale del importe del tramo vecino.
 * Rechaza la sección si los montos no crecen, hay topes después de pisos,
 * o el primer piso no continúa al último tope.
 * @param {Array<{ monto: number, tope: boolean }>} filas
 * @returns {Array<{ montoMinimo: number|null, montoMaximo: number|null }>|null}
 */
function derivarLimites(filas) {
  if (!filas.length) return null

  for (let i = 1; i < filas.length; i += 1) {
    if (filas[i].monto <= filas[i - 1].monto) return null
  }

  const primerPiso = filas.findIndex(fila => !fila.tope)
  if (primerPiso !== -1) {
    for (let i = primerPiso; i < filas.length; i += 1) {
      if (filas[i].tope) return null
    }
    if (primerPiso > 0) {
      const ultimoTope = filas[primerPiso - 1]
      if (filas[primerPiso].monto !== ultimoTope.monto + 1) return null
    }
  }

  return filas.map((fila, indice) => {
    const anterior = filas[indice - 1]
    const siguiente = filas[indice + 1]

    if (fila.tope) {
      return {
        montoMinimo: anterior?.tope ? anterior.monto + 1 : null,
        montoMaximo: fila.monto,
      }
    }

    return {
      montoMinimo: fila.monto,
      montoMaximo: siguiente && !siguiente.tope ? siguiente.monto - 1 : null,
    }
  })
}

/**
 * Fila de clásico con monto y tasas pegadas (`hasta $2.999.99917,00…`).
 * El importe usa puntos de miles; la tasa, coma. No hay otra frontera.
 * @param {string} linea
 */
function parsearFilaClasica(linea) {
  const encabezado = linea
    .trim()
    .match(
      /^Tasa nominal anual\s*\(TNA\)\s+(hasta|a\s+partir\s+de)\s*(\$|USD)\s*/i,
    )
  if (!encabezado) return null

  let resto = linea.trim().slice(encabezado[0].length)
  const montoMatch = resto.match(/^(\d{1,3}(?:\.\d{3})+)/)
  if (!montoMatch) return null

  const monto = parsearMonto(montoMatch[1])
  if (monto == null) return null
  resto = resto.slice(montoMatch[0].length)

  /** @type {number[]} */
  const celdas = []
  while (resto.length > 0) {
    const tasa = resto.match(/^(\d{1,3}),(\d{2})/)
    if (!tasa) return null
    celdas.push(Number(`${tasa[1]}.${tasa[2]}`))
    resto = resto.slice(tasa[0].length)
  }

  if (celdas.length === 0) return null

  return {
    etiqueta: encabezado[1],
    moneda: encabezado[2] === '$' ? 'ars' : 'usd',
    monto,
    celdas,
  }
}

/**
 * @param {string[]} lineas
 * @returns {'ars'|'usd'|'mixta'|null}
 */
function monedaDeLineas(lineas) {
  /** @type {Set<string>} */
  const monedas = new Set()

  for (const linea of lineas) {
    const tieneUsd = /\bUSD\b/.test(linea)
    const tienePeso = /\$/.test(linea)
    if (tieneUsd && tienePeso) return 'mixta'
    if (tieneUsd) monedas.add('usd')
    else if (tienePeso) monedas.add('ars')
  }

  if (monedas.size !== 1) return monedas.size === 0 ? null : 'mixta'
  return /** @type {'ars'|'usd'} */ ([...monedas][0])
}

/**
 * @param {Array<{ etiqueta: string, moneda: string, monto: number, celdas: number[] }|null>} filas
 * @param {number[]} plazos
 * @param {'ars'|'usd'} moneda
 */
function armarTramosClasicos(filas, plazos, moneda) {
  if (
    filas.some(
      fila =>
        !fila ||
        fila.moneda !== moneda ||
        fila.celdas.length !== plazos.length,
    )
  ) {
    return null
  }

  const limites = derivarLimites(
    filas.map(fila => ({
      monto: fila.monto,
      tope: esTope(fila.monto, fila.etiqueta),
    })),
  )
  if (!limites) return null

  /** @type {Array<object>} */
  const tramos = []

  for (let i = 0; i < filas.length; i += 1) {
    for (let j = 0; j < plazos.length; j += 1) {
      const tna = porcentajeADecimal(filas[i].celdas[j])
      if (tna == null) return null

      tramos.push({
        montoMinimo: limites[i].montoMinimo,
        montoMaximo: limites[i].montoMaximo,
        plazoMinDias: plazos[j],
        plazoMaxDias: plazos[j],
        tna,
      })
    }
  }

  if (tramos.length !== filas.length * plazos.length) return null
  return ordenarTasas(tramos)
}

function ordenarTasas(tasas) {
  return [...tasas].sort((a, b) => {
    if (a.plazoMinDias !== b.plazoMinDias) {
      return a.plazoMinDias - b.plazoMinDias
    }
    return (a.montoMinimo ?? 0) - (b.montoMinimo ?? 0)
  })
}

/**
 * ARS lleva `$` y USD lleva `USD`. Los plazos salen de la línea anterior.
 * Una fila desalineada anula solo esa moneda.
 * @param {string} texto
 * @param {'ars'|'usd'} id
 * @returns {Array<object>|null}
 */
function tasasClasicas(texto, id) {
  /** @type {{ ars: Array<object>|null, usd: Array<object>|null }} */
  const tasas = { ars: null, usd: null }
  /** @type {{ ars: boolean, usd: boolean }} */
  const roto = { ars: false, usd: false }

  const fallar = moneda => {
    roto[moneda] = true
    tasas[moneda] = null
  }

  for (const bloque of bloquesPorPlazo(texto)) {
    if (!/^\d+$/.test(bloque.token)) continue

    const lineas = bloque.cuerpo.filter(linea =>
      /tasa nominal anual/i.test(linea),
    )
    const moneda = monedaDeLineas(lineas)
    if (!moneda) continue
    if (moneda === 'mixta') {
      fallar('ars')
      fallar('usd')
      continue
    }
    if (roto[moneda] || tasas[moneda]) {
      fallar(moneda)
      continue
    }

    const plazos = separarPlazosCrecientes(bloque.token)
    const filas = plazos ? lineas.map(parsearFilaClasica) : null
    const tramos =
      plazos && filas ? armarTramosClasicos(filas, plazos, moneda) : null
    if (!tramos) {
      fallar(moneda)
      continue
    }

    tasas[moneda] = tramos
  }

  return roto[id] ? null : tasas[id]
}

function tnaReferencia30(tasas) {
  return (
    tasas.find(tasa => tasa.plazoMinDias === 30 && tasa.montoMinimo == null)
      ?.tna ??
    tasas.find(tasa => tasa.plazoMinDias === 30)?.tna ??
    null
  )
}

/**
 * @param {string} texto
 * @returns {{ tasas: Array<object>, tnaClientes: number|null, condiciones: string, condicionesCorto: string }|null}
 */
export function parsearBbvaPlazoFijoArs(texto) {
  if (!texto || typeof texto !== 'string') return null

  const tasas = tasasClasicas(texto, 'ars')
  if (!tasas?.length) return null

  return {
    tasas,
    tnaClientes: tnaReferencia30(tasas),
    condiciones: `Plazo fijo clásico en pesos. ${CONDICIONES_ARS}.`,
    condicionesCorto: CONDICIONES_ARS,
  }
}

/**
 * @param {string} texto
 * @param {string} [pdfUrl]
 */
export function parsearBbvaPlazoFijoUsd(
  texto,
  pdfUrl = URL_BBVA_PLAZO_FIJO_PDF,
) {
  if (!texto || typeof texto !== 'string') return null

  const base = tasasClasicas(texto, 'usd')
  if (!base?.length) return null

  const tasas = base.map(tasa => ({
    ...tasa,
    tea: calcularTeaDesdeTna(tasa.tna),
    etiqueta: CANAL_USD,
  }))
  const tna = tnaReferencia30(tasas)
  const tea =
    tasas.find(tasa => tasa.plazoMinDias === 30 && tasa.montoMinimo == null)
      ?.tea ??
    tasas.find(tasa => tasa.plazoMinDias === 30)?.tea ??
    null

  return {
    entidad: 'BANCO BBVA ARGENTINA S.A.',
    nombreComercial: 'BBVA',
    logo: LOGO_BBVA,
    moneda: 'USD',
    canal: CANAL_USD,
    enlace: pdfUrl || URL_BBVA_PLAZO_FIJO_PDF,
    condiciones: `Plazo fijo clásico en dólares. ${CANAL_USD}.`,
    condicionesCorto: CANAL_USD,
    tna,
    tea,
    tasas,
  }
}

const TITULO_UVA_PRECANCELABLE =
  /PLAZO\s+FIJO\s+UVA\s*[-–—]\s*PRECANCELABLE/i

/**
 * Porcentajes pegados después de una etiqueta (`2,50%3,00%`).
 * @param {string} linea
 * @param {RegExp} etiqueta
 * @returns {number[]|null}
 */
function porcentajesPegados(linea, etiqueta) {
  const match = linea.trim().match(etiqueta)
  if (!match) return null

  let resto = linea.trim().slice(match[0].length).trim()
  /** @type {number[]} */
  const tasas = []

  while (resto.length > 0) {
    const tasa = resto.match(/^(\d{1,3}),(\d{2})%/)
    if (!tasa) return null
    tasas.push(Number(`${tasa[1]}.${tasa[2]}`))
    resto = resto.slice(tasa[0].length)
  }

  return tasas.length > 0 ? tasas : null
}

/**
 * @param {Array<{ plazoMinDias: number, plazoMaxDias: number }>} plazos
 */
function tramoCreciente(plazos) {
  return plazos.every((plazo, indice) => {
    if (plazo.plazoMinDias > plazo.plazoMaxDias) return false
    if (indice === 0) return true
    return plazo.plazoMinDias > plazos[indice - 1].plazoMaxDias
  })
}

/**
 * La tabla precancelable es la de la izquierda: los dos cuadros UVA
 * comparten la línea de plazos y la de TNA. La precancelación solo
 * corresponde a la izquierda, así que se publican sus primeras N columnas.
 * @param {string} texto
 * @param {string} [pdfUrl]
 * @returns {Array<object>}
 */
export function parsearBbvaUvaPrecancelable(
  texto,
  pdfUrl = URL_BBVA_PLAZO_FIJO_PDF,
) {
  if (!texto || typeof texto !== 'string') return []
  if (!TITULO_UVA_PRECANCELABLE.test(texto)) return []

  const bloques = bloquesPorPlazo(texto).filter(bloque =>
    bloque.token.includes('-'),
  )
  if (bloques.length !== 1) return []

  const plazos = separarPlazosUva(bloques[0].token)
  if (!plazos) return []

  const lineasTna = bloques[0].cuerpo.filter(linea =>
    /^TNA\d/i.test(linea.trim()),
  )
  const lineasPrec = bloques[0].cuerpo.filter(linea =>
    /^Tasa de Precancelaci[oó]n/i.test(linea.trim()),
  )
  if (lineasTna.length !== 1 || lineasPrec.length !== 1) return []

  const tnas = porcentajesPegados(lineasTna[0], /^TNA/i)
  const precancelaciones = porcentajesPegados(
    lineasPrec[0],
    /^Tasa de Precancelaci[oó]n/i,
  )
  if (!tnas || !precancelaciones) return []
  if (tnas.length !== plazos.length) return []
  if (precancelaciones.length < 1 || precancelaciones.length > plazos.length) {
    return []
  }

  const elegidos = plazos.slice(0, precancelaciones.length)
  if (!tramoCreciente(elegidos)) return []

  /** @type {Array<object>} */
  const items = []

  for (let i = 0; i < elegidos.length; i += 1) {
    const tna = porcentajeADecimal(tnas[i])
    const tnaPrecancelacion = porcentajeADecimal(precancelaciones[i])
    if (tna == null || tnaPrecancelacion == null) return []

    const plazo = elegidos[i]
    items.push({
      id: i === 0 ? 'bbva' : `bbva-${plazo.plazoMinDias}`,
      entidad: 'BANCO BBVA ARGENTINA S.A.',
      logo: LOGO_BBVA,
      enlace: pdfUrl || URL_BBVA_PLAZO_FIJO_PDF,
      canal: CANAL_UVA,
      moneda: 'ARS',
      plazoMinDias: plazo.plazoMinDias,
      plazoMaxDias: plazo.plazoMaxDias,
      plazoPrecancelacionDias: null,
      avisoPrecancelacionDias: null,
      montoMinimo: null,
      montoMaximo: null,
      modalidad: null,
      tna,
      tea: calcularTeaDesdeTna(tna),
      tnaPrecancelacion,
      teaPrecancelacion: calcularTeaDesdeTna(tnaPrecancelacion),
    })
  }

  return items
}

/**
 * @param {Array<object>} items
 * @param {{ tasas?: Array<object>, condiciones?: string, condicionesCorto?: string }|null} detalle
 */
export function enriquecerPlazoFijoConBbva(items, detalle) {
  if (!detalle?.tasas?.length) return items

  return items.map(item => {
    if (!item.entidad?.toUpperCase().includes('BBVA')) return item

    const tna30 = tnaReferencia30(detalle.tasas)

    return {
      ...item,
      enlace: item.enlace || URL_BBVA_PLAZO_FIJO,
      tasas: detalle.tasas,
      condiciones: detalle.condiciones ?? null,
      condicionesCorto: detalle.condicionesCorto ?? null,
      ...(tna30 != null ? { tnaClientes: tna30 } : {}),
    }
  })
}

function bufferEmpiezaConPdf(buffer) {
  const bytes = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer ?? [])
  if (bytes.length < 4) return false
  return bytes.subarray(0, 4).toString('latin1') === '%PDF'
}

async function resolverUrlPdf() {
  try {
    const html = await fetchHtmlWithScrapiar(log, URL_BBVA_PLAZO_FIJO, {
      effort: 'min',
    })
    const url = resolverUrlPdfBbvaPlazoFijo(html)
    if (url) return url

    logMensaje(
      log,
      'Landing de BBVA sin link pizarrapf, uso el PDF de respaldo',
    )
  } catch (error) {
    logMensaje(log, 'Landing de BBVA falló, uso el PDF de respaldo', {
      errorMessage: error.message,
    })
  }

  return URL_BBVA_PLAZO_FIJO_PDF
}

async function descargarDocumentoBbvaPlazoFijo() {
  const pdfUrl = await resolverUrlPdf()
  logMensaje(log, 'Descargando PDF de plazos fijos BBVA', { pdfUrl })

  const { buffer } = await fetchFileWithScrapiar(log, pdfUrl)
  if (!bufferEmpiezaConPdf(buffer)) {
    logMensaje(log, 'BBVA respondió un archivo que no es PDF', { pdfUrl })
    return null
  }

  try {
    const parsed = await pdf(buffer)
    const texto = String(parsed?.text || '')
    if (!texto.trim()) {
      logMensaje(log, 'PDF de BBVA sin texto', { pdfUrl })
      return null
    }
    return { texto, pdfUrl }
  } catch (error) {
    logError(log, error)
    logMensaje(log, 'No se pudo leer el PDF de BBVA', {
      pdfUrl,
      errorMessage: error.message,
    })
    return null
  }
}

/**
 * Una sola descarga por proceso. Un fallo no queda cacheado.
 * @returns {Promise<{ texto: string, pdfUrl: string }|null>}
 */
export async function obtenerDocumentoBbvaPlazoFijo() {
  if (!promesaDocumento) {
    promesaDocumento = descargarDocumentoBbvaPlazoFijo().then(
      documento => {
        if (documento == null) promesaDocumento = null
        return documento
      },
      error => {
        promesaDocumento = null
        throw error
      },
    )
  }

  return promesaDocumento
}

export async function extraerBbvaPlazoFijo() {
  try {
    const documento = await obtenerDocumentoBbvaPlazoFijo()
    if (!documento) return null

    const detalle = parsearBbvaPlazoFijoArs(documento.texto)
    if (!detalle) {
      logMensaje(log, 'No se parsearon tasas ARS de BBVA')
      return null
    }

    logMensaje(log, 'Tasas BBVA ARS extraídas', {
      tramos: detalle.tasas.length,
      tna30: detalle.tnaClientes,
      pdfUrl: documento.pdfUrl,
    })
    return detalle
  } catch (error) {
    logError(log, error)
    return null
  }
}

export async function extraerBbvaPlazoFijoUsd() {
  try {
    const documento = await obtenerDocumentoBbvaPlazoFijo()
    if (!documento) return null

    const item = parsearBbvaPlazoFijoUsd(documento.texto, documento.pdfUrl)
    if (!item) {
      logMensaje(log, 'No se parsearon tasas USD de BBVA')
      return null
    }

    logMensaje(log, 'Tasas BBVA USD extraídas', {
      tramos: item.tasas.length,
      tna30: item.tna,
      pdfUrl: documento.pdfUrl,
    })
    return item
  } catch (error) {
    logError(log, error)
    return null
  }
}

export async function extraerBbvaUvaPrecancelable() {
  try {
    const documento = await obtenerDocumentoBbvaPlazoFijo()
    const items = documento
      ? parsearBbvaUvaPrecancelable(documento.texto, documento.pdfUrl)
      : []

    if (items.length === 0) {
      logMensaje(log, 'No se parsearon tasas UVA precancelables de BBVA')
    }

    return items
  } catch (error) {
    logError(log, error)
    logMensaje(log, 'No se parsearon tasas UVA precancelables de BBVA')
    return []
  }
}
