import { load } from 'cheerio'
import {
  EMBALSES_POR_ID_AIC,
  FILAS_CAUDALES_PROGRAMADOS,
  SITIO_BASE,
} from '@/energia/aic/catalogo.js'
import {
  claveEtiqueta,
  fechaDesdeDma,
  fechaDesdeTextoLargo,
  normalizarTexto,
  parsearNumero,
  slugEmbalse,
} from '@/energia/aic/normalizacion/texto.js'

const CAMPOS_NIVEL = [
  'coronamiento',
  'nivelMaximo',
  'nivelMaximoNormal',
  'nivelActual',
  'nivelMinimoNormal',
  'nivelMinimoExtraordinario',
]

const CAMPOS_CAUDAL = [
  'caudalEntrante',
  'caudalTurbinado',
  'caudalVertido',
  'caudalErogado',
  'caudalDerivado',
]

/**
 * @param {string} href
 * @param {string} [base]
 * @returns {{ aicId: number, token: string, url: string }|null}
 */
export function parsearEnlaceDetalle(href, base = `${SITIO_BASE}/`) {
  const crudo = normalizarTexto(href).replace(/&amp;/g, '&')
  if (!crudo) return null

  let url
  try {
    url = new URL(crudo, base)
  } catch {
    return null
  }

  const aicId = Number(url.searchParams.get('a'))
  const token = url.searchParams.get('z')
  if (!Number.isFinite(aicId) || !token) return null

  return { aicId, token, url: url.toString() }
}

/**
 * @param {string} html
 * @returns {Array<{
 *   aicId: number,
 *   token: string,
 *   url: string,
 *   nombre: string,
 *   lat: number|null,
 *   lon: number|null,
 * }>}
 */
export function parsearListaEmbalses(html) {
  const $ = load(String(html || ''))
  const filas = []
  const vistos = new Set()

  const $tabla = $('#body_TabEmbalses_Tab2_grilla tr')
  const $filas = $tabla.length ? $tabla : $('table tbody tr')

  $filas.each((_, tr) => {
    const celdas = $(tr).find('td')
    if (celdas.length < 4) return

    const href = $(celdas[3]).find('a').attr('href') || ''
    const enlace = parsearEnlaceDetalle(href)
    if (!enlace || vistos.has(enlace.aicId)) return

    vistos.add(enlace.aicId)
    filas.push({
      ...enlace,
      nombre: normalizarTexto($(celdas[0]).text()),
      lat: parsearNumero($(celdas[1]).text()),
      lon: parsearNumero($(celdas[2]).text()),
    })
  })

  if (!filas.length) {
    $('a[href*="embalses-detalle"]').each((_, a) => {
      const enlace = parsearEnlaceDetalle($(a).attr('href') || '')
      if (!enlace || vistos.has(enlace.aicId)) return
      vistos.add(enlace.aicId)
      const catalogo = EMBALSES_POR_ID_AIC.get(enlace.aicId)
      filas.push({
        ...enlace,
        nombre: catalogo?.nombre || '',
        lat: catalogo?.lat ?? null,
        lon: catalogo?.lon ?? null,
      })
    })
  }

  return filas
}

/**
 * @param {string} clave
 * @param {string} etiquetaOriginal
 * @returns {{ campo: string, destino: string|null }|null}
 */
export function mapearEtiqueta(clave, etiquetaOriginal) {
  switch (clave) {
    case 'coronamiento':
      return { campo: 'coronamiento', destino: null }
    case 'nivel maximo':
      return { campo: 'nivelMaximo', destino: null }
    case 'nivel maximo normal':
      return { campo: 'nivelMaximoNormal', destino: null }
    case 'nivel actual':
      return { campo: 'nivelActual', destino: null }
    case 'nivel minimo normal':
      return { campo: 'nivelMinimoNormal', destino: null }
    case 'nivel minimo extraordinario':
      return { campo: 'nivelMinimoExtraordinario', destino: null }
    case 'caudal entrante':
      return { campo: 'caudalEntrante', destino: null }
    case 'caudal turbinado':
      return { campo: 'caudalTurbinado', destino: null }
    case 'caudal vertido':
      return { campo: 'caudalVertido', destino: null }
    case 'caudal total erogado':
    case 'caudal erogado':
      return { campo: 'caudalErogado', destino: null }
    default:
      break
  }

  if (clave.startsWith('caudal derivado')) {
    const destinoMatch =
      normalizarTexto(etiquetaOriginal).match(/derivado\s+a\s+(.+)$/i)
    return {
      campo: 'caudalDerivado',
      destino: destinoMatch
        ? normalizarTexto(destinoMatch[1].replace(/\([^)]*\)/g, ''))
        : null,
    }
  }

  if (clave.startsWith('caudal a ')) {
    const destinoMatch =
      normalizarTexto(etiquetaOriginal).match(/caudal\s+a\s+(.+)$/i)
    return {
      campo: 'caudalDerivado',
      destino: destinoMatch
        ? normalizarTexto(destinoMatch[1].replace(/\([^)]*\)/g, ''))
        : null,
    }
  }

  return null
}

/**
 * @returns {Record<string, number|null>}
 */
export function medicionesVacias() {
  const vacio = {}
  for (const campo of [...CAMPOS_NIVEL, ...CAMPOS_CAUDAL]) vacio[campo] = null
  return vacio
}

/**
 * @param {string} html
 * @returns {{
 *   nombre: string,
 *   mediciones: Record<string, number|null>,
 *   destino: string|null,
 *   otros: Record<string, number|string>,
 * }}
 */
export function parsearDetalleEmbalse(html) {
  const $ = load(String(html || ''))
  const nombre = normalizarTexto($('#body_lblnombre').text())
  const mediciones = medicionesVacias()
  const otros = {}
  let destino = null

  const $filas = $('#body_TabSintesis_TabDatos_grilla tr')
  const filas = $filas.length ? $filas : $('table tr')

  filas.each((_, tr) => {
    const celdas = $(tr).find('td')
    if (celdas.length < 2) return

    const etiqueta = normalizarTexto($(celdas[0]).text())
    const valorTexto = normalizarTexto($(celdas[1]).text())
    if (!etiqueta) return

    const clave = claveEtiqueta(etiqueta)
    const mapeo = mapearEtiqueta(clave, etiqueta)
    const numero = parsearNumero(valorTexto)

    if (!mapeo) {
      otros[etiqueta] = numero == null ? valorTexto : numero
      return
    }

    mediciones[mapeo.campo] = numero
    if (mapeo.destino) destino = mapeo.destino
  })

  return { nombre, mediciones, destino, otros }
}

/**
 * @param {object} mediciones
 * @returns {{
 *   posicionNormal: number|null,
 *   posicionBase: 'normal'|'extraordinario'|null,
 *   estado: 'debajo-minimo-normal'|'normal'|'sobre-maximo-normal'|null,
 * }}
 */
export function calcularPosicion(mediciones) {
  const actual = mediciones?.nivelActual
  const minNormal = mediciones?.nivelMinimoNormal
  const maxNormal = mediciones?.nivelMaximoNormal
  const minExtra = mediciones?.nivelMinimoExtraordinario
  const maximo = mediciones?.nivelMaximo

  let posicionNormal = null
  let posicionBase = null

  if (
    Number.isFinite(actual) &&
    Number.isFinite(minNormal) &&
    Number.isFinite(maxNormal) &&
    maxNormal !== minNormal
  ) {
    posicionNormal = redondear(
      ((actual - minNormal) / (maxNormal - minNormal)) * 100,
      2,
    )
    posicionBase = 'normal'
  } else if (
    Number.isFinite(actual) &&
    Number.isFinite(minExtra) &&
    Number.isFinite(maximo) &&
    maximo !== minExtra
  ) {
    posicionNormal = redondear(
      ((actual - minExtra) / (maximo - minExtra)) * 100,
      2,
    )
    posicionBase = 'extraordinario'
  }

  let estado = null
  if (Number.isFinite(actual)) {
    if (Number.isFinite(minNormal) && actual < minNormal) {
      estado = 'debajo-minimo-normal'
    } else if (Number.isFinite(maxNormal) && actual > maxNormal) {
      estado = 'sobre-maximo-normal'
    } else if (Number.isFinite(minNormal) || Number.isFinite(maxNormal)) {
      estado = 'normal'
    }
  }

  return { posicionNormal, posicionBase, estado }
}

/**
 * @param {number} valor
 * @param {number} decimales
 */
export function redondear(valor, decimales) {
  if (!Number.isFinite(valor)) return null
  const factor = 10 ** decimales
  return Math.round(valor * factor) / factor
}

function idFilaProgramada(nombre) {
  const clave = claveEtiqueta(nombre)
  const conocida = FILAS_CAUDALES_PROGRAMADOS.find(
    fila => claveEtiqueta(fila.nombre) === clave,
  )
  if (conocida) return conocida
  return { id: slugEmbalse(nombre), nombre: normalizarTexto(nombre) }
}

/**
 * Parse the AIC programmed-outflow table.
 * Layout: header rows, then each reservoir uses two rows — maxima then minima.
 * The first date column is the latest reported outflow, not a programmed day.
 *
 * @param {string} html
 */
export function parsearCaudalesProgramados(html) {
  const $ = load(String(html || ''))
  const fechaPublicacion =
    fechaDesdeTextoLargo($('#body_LabelFecha').text()) ||
    fechaDesdeTextoLargo($('h4 small').text())

  const $tabla = $('#body_TablaCaudales')
  if (!$tabla.length) {
    throw new Error(
      'AIC caudales: no se encontró la tabla de caudales programados',
    )
  }

  const filas = $tabla.find('tr').toArray()
  if (filas.length < 3) {
    throw new Error('AIC caudales: tabla incompleta')
  }

  const fechas = []
  $(filas[1])
    .find('td,th')
    .each((_, celda) => {
      const fecha = fechaDesdeDma($(celda).text())
      if (fecha) fechas.push(fecha)
    })

  if (fechas.length < 2) {
    throw new Error('AIC caudales: no se pudieron leer las fechas de la tabla')
  }

  const fechaErogado = fechas[0]
  const fechasProgramadas = fechas.slice(1)
  const embalses = []

  for (let i = 2; i < filas.length; i++) {
    const $fila = $(filas[i])
    const $nombre = $fila.find('.HeaderCaudalesFila, td[rowspan="2"]').first()
    if (!$nombre.length) continue

    const nombre = normalizarTexto($nombre.text())
    if (!nombre) continue

    const $erogado = $fila.find('.ErogadoCaudalesFila')
    const erogadoTexto = $erogado.length
      ? $erogado.text()
      : $fila.find('td[rowspan="2"]').eq(1).text() ||
        $fila.find('td').eq(1).text()

    const maximos = []
    $fila.find('td').each((_, td) => {
      const $td = $(td)
      if ($td.is('[rowspan]') || $td.hasClass('HeaderCaudalesFila')) return
      if ($td.hasClass('ErogadoCaudalesFila')) return
      maximos.push(parsearNumero($td.text()))
    })

    const $mins = $(filas[i + 1] || null)
    const minimos = []
    if ($mins.length) {
      $mins.find('td').each((_, td) => {
        minimos.push(parsearNumero($(td).text()))
      })
      i += 1
    }

    const catalogo = idFilaProgramada(nombre)
    const programado = fechasProgramadas.map((fecha, indice) => ({
      fecha,
      maximo: maximos[indice] ?? null,
      minimo: minimos[indice] ?? null,
    }))

    embalses.push({
      id: catalogo.id,
      nombre: catalogo.nombre,
      erogadoActual: {
        fecha: fechaErogado,
        valor: parsearNumero(erogadoTexto),
      },
      programado,
    })
  }

  if (!embalses.length) {
    throw new Error('AIC caudales: no se leyeron filas de embalses')
  }

  return {
    fechaPublicacion: fechaPublicacion || fechasProgramadas[0] || fechaErogado,
    fechaErogado,
    fechasProgramadas,
    embalses,
  }
}

export { CAMPOS_CAUDAL, CAMPOS_NIVEL }
