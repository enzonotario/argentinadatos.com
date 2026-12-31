import axios from 'axios'
import { load } from 'cheerio'
import { logGrupo, logError, logMensaje } from '@/log.js'
import { parsePorcentaje } from './parsePorcentaje.js'

const URL = 'https://www.efectivosi.com.ar/cargos-comisiones'

const log = logGrupo({
  fuente: 'extraerEfectivoSiPrestamosPersonales',
  tipo: 'extraccion',
})

/**
 * Líneas publicadas → producto y condiciones. Las refinanciaciones quedan
 * afuera: son para deudas existentes y no compiten con un préstamo nuevo.
 */
const LINEAS = [
  {
    patron: /haberes/i,
    producto: 'Préstamo por descuento de haberes',
    condiciones: 'Descuento de haberes',
  },
  {
    patron: /anses/i,
    producto: 'Préstamo ANSES',
    condiciones: 'Titulares de haberes de ANSES',
  },
  {
    patron: /en efectivo/i,
    producto: 'Préstamo en efectivo',
    condiciones: null,
  },
  {
    patron: /anticipo/i,
    producto: 'Anticipo recurrente',
    condiciones: 'Se devuelve en 1 cuota',
  },
]

const COLUMNAS = {
  concepto: /^concepto/i,
  montoMax: /^montos? m[aá]ximo/i,
  plazoMax: /^plazos? m[aá]ximo/i,
  tna: /^tna/i,
  tea: /^tea/i,
  cftTea: /^cft \(tea\)/i,
  cancelacion: /^comisi[oó]n por cancelaci[oó]n/i,
}

function parseEntero(texto) {
  const valor = Number.parseInt(String(texto).replace(/[^\d]/g, ''), 10)

  return Number.isNaN(valor) ? null : valor
}

/**
 * Las filas comentadas en el HTML son líneas dadas de baja: cheerio las ignora.
 *
 * @param {string} html
 * @returns {Array<object>}
 */
export function parsearEfectivoSi(html) {
  const $ = load(html)
  $('br').replaceWith(' ')

  const celdas = tr =>
    $(tr)
      .find('td')
      .toArray()
      .map(td => $(td).text().replace(/\s+/g, ' ').trim())

  const tabla = $('h1')
    .filter((_, h1) => /^pr[eé]stamos personales$/i.test($(h1).text().trim()))
    .first()
    .closest('.box-inside')
    .find('table')
    .first()
  const [cabecera, ...filas] = tabla.find('tr').toArray().map(celdas)

  if (!cabecera) return []

  const indices = {}

  for (const [clave, patron] of Object.entries(COLUMNAS)) {
    indices[clave] = cabecera.findIndex(texto => patron.test(texto))
    if (indices[clave] === -1) return []
  }

  const ofertas = []

  for (const fila of filas) {
    if (fila.length !== cabecera.length) continue

    const linea = LINEAS.find(({ patron }) =>
      patron.test(fila[indices.concepto]),
    )
    const tna = parsePorcentaje(fila[indices.tna])
    const tea = parsePorcentaje(fila[indices.tea])
    const cftTea = parsePorcentaje(fila[indices.cftTea])
    const plazoMaxMeses = parseEntero(fila[indices.plazoMax])

    if (
      !linea ||
      !plazoMaxMeses ||
      tna === null ||
      tea === null ||
      cftTea === null
    ) {
      continue
    }

    ofertas.push({
      entidad: 'EFECTIVOSI',
      nombreComercial: 'Efectivo Sí',
      producto: linea.producto,
      tna,
      tea,
      cftTna: null,
      cftTea,
      tipoTasa: 'fija',
      moneda: 'ARS',
      requiereCliente: null,
      condiciones: linea.condiciones,
      enlace: URL,
      vigenciaDesde: null,
      vigenciaHasta: null,
      metadata: {
        plazoMesesEjemplo: Math.min(12, plazoMaxMeses),
        // La página solo publica el plazo máximo.
        plazoMinMeses: 1,
        plazoMaxMeses,
        tasasPorPlazo: [{ plazoMinMeses: 1, plazoMaxMeses, tna, tea, cftTea }],
        montoMax: parseEntero(fila[indices.montoMax]),
        cargoCancelacionAnticipada: parsePorcentaje(fila[indices.cancelacion]),
      },
    })
  }

  return ofertas
}

export async function extraerEfectivoSi() {
  try {
    const respuesta = await axios.get(URL, {
      responseType: 'text',
      timeout: 20000,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; ArgentinaDatos/1.0; +https://argentinadatos.com)',
        Accept: 'text/html,*/*;q=0.8',
      },
    })
    const ofertas = parsearEfectivoSi(String(respuesta.data))

    logMensaje(log, 'Efectivo Sí parseado', { ofertas: ofertas.length })

    return ofertas
  } catch (error) {
    logError(log, error)
    return []
  }
}
