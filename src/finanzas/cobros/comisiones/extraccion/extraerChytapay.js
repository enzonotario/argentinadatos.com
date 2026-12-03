import axios from 'axios'
import { logGrupo, logError, logMensaje } from '@/log.js'
import {
  crearComisionCobro,
  parseArancelTexto,
} from '@/finanzas/cobros/comisiones/extraccion/parseArancel.js'

export const CHYTAPAY_HOME_URL = 'https://chytapay.com.ar/'
export const CHYTAPAY_LLM_INFO_URL = 'https://chytapay.com.ar/llm-info/'

const log = logGrupo({
  fuente: 'extraerChytapayComisionesCobro',
  tipo: 'extraccion',
})

const CONDICIONES_BASE =
  'Sin abono mensual, sin costo de alta y sin mínimos. La comisión se cobra al momento del retiro; el cobro se acredita completo. Acreditación inmediata; retiro inmediato a cuentas de la misma titularidad.'

/**
 * @param {string} raw
 */
export function textoPlanoChytapay(raw) {
  return String(raw)
    .replace(/\\+/g, '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h\d|li|tr|section)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n+/g, '\n')
    .trim()
}

/**
 * @param {object} parcial
 */
function filaChytapay(parcial) {
  const parsed = parseArancelTexto(parcial.arancelTexto)
  if (parsed.arancel === null) return null

  return crearComisionCobro({
    entidad: 'chytapay',
    nombreComercial: 'Chytapay',
    producto: parcial.producto,
    canal: parcial.canal,
    medioPago: parcial.medioPago,
    arancel: parsed.arancel,
    arancelEsTope: false,
    incluyeIva: false,
    ivaAdicional: true,
    acreditacionTipo: 'inmediata',
    acreditacionPlazoHabiles: 0,
    acreditacionLabel: 'Acreditación inmediata',
    condiciones: [CONDICIONES_BASE, parcial.condiciones]
      .filter(Boolean)
      .join(' '),
    enlace: parcial.enlace,
    metadata: {
      fuenteUrl: parcial.enlace,
      celdaOriginal: `${parcial.producto} ${parcial.arancelTexto}`
        .replace(/\s+/g, ' ')
        .trim(),
    },
  })
}

/**
 * Extrae tarifas publicadas en /llm-info/ (fuente estructurada oficial).
 * @param {string} html
 */
export function parsearChytapayLlmInfo(html) {
  const texto = textoPlanoChytapay(html)
  const filas = []

  const base =
    /Chytapay y Chyta Empresa:\s*([\d.,]+\s*%\s*\+\s*IVA)/i.exec(texto) ||
    /1\s*%\s*\+\s*IVA\s*\(1[,.]21\s*%\s*final\)/i.exec(texto)
  if (base) {
    const arancelTexto = base[1] || '1% + IVA'
    const fila = filaChytapay({
      producto: 'Cobro por transferencia',
      canal: 'link',
      medioPago: 'otro',
      arancelTexto,
      enlace: CHYTAPAY_LLM_INFO_URL,
      condiciones:
        'Cobro por transferencia a CVU (Chytapay / Chyta Empresa). Medio: transferencia bancaria o billetera.',
    })
    if (fila) filas.push(fila)
  }

  const arca =
    /total queda en\s*([\d.,]+\s*%\s*\+\s*IVA)/i.exec(texto) ||
    /1[,.]75\s*%\s*\+\s*IVA/i.exec(texto)
  if (arca) {
    const arancelTexto = arca[1] || '1,75% + IVA'
    const fila = filaChytapay({
      producto: 'Cobro por transferencia + facturación ARCA',
      canal: 'link',
      medioPago: 'otro',
      arancelTexto,
      enlace: CHYTAPAY_LLM_INFO_URL,
      condiciones:
        'Incluye servicio de facturación automática en ARCA (0,75% + IVA adicional sobre el 1% base).',
    })
    if (fila) filas.push(fila)
  }

  const api =
    /integraciones\s*\(Chyta API y widget de checkout\):\s*([\d.,]+\s*%\s*\+\s*IVA)/i.exec(
      texto,
    ) || /0[,.]8\s*%\s*\+\s*IVA/i.exec(texto)
  if (api) {
    const arancelTexto = api[1] || '0,8% + IVA'
    const fila = filaChytapay({
      producto: 'Chyta API / widget checkout',
      canal: 'checkout',
      medioPago: 'otro',
      arancelTexto,
      enlace: CHYTAPAY_LLM_INFO_URL,
      condiciones:
        'Tarifa para cobros vía Chyta API o widget de checkout (transferencia).',
    })
    if (fila) filas.push(fila)
  }

  return filas
}

/**
 * Fallback: home publica 1% + IVA en #costo / hero.
 * @param {string} html
 */
export function parsearChytapayHome(html) {
  const texto = textoPlanoChytapay(html)
  if (!/1\s*%\s*\+\s*IVA/i.test(texto)) return []

  const fila = filaChytapay({
    producto: 'Cobro por transferencia',
    canal: 'link',
    medioPago: 'otro',
    arancelTexto: '1% + IVA',
    enlace: `${CHYTAPAY_HOME_URL}#costo`,
    condiciones:
      'Cobro por transferencia a CVU. Medio: transferencia bancaria o billetera.',
  })

  return fila ? [fila] : []
}

/**
 * Prefer llm-info; si falla, usa home.
 * @param {string} llmHtml
 * @param {string} [homeHtml]
 */
export function parsearChytapay(llmHtml, homeHtml = '') {
  const desdeLlm = parsearChytapayLlmInfo(llmHtml)
  if (desdeLlm.length) return desdeLlm
  return parsearChytapayHome(homeHtml)
}

async function fetchHtml(url) {
  const respuesta = await axios.get(url, {
    timeout: 20000,
    headers: {
      'User-Agent':
        'Mozilla/5.0 (compatible; ArgentinaDatosBot/1.0; +https://argentinadatos.com)',
      Accept: 'text/html,application/xhtml+xml',
    },
  })
  return String(respuesta.data ?? '')
}

export async function extraerChytapay() {
  try {
    const [llmHtml, homeHtml] = await Promise.all([
      fetchHtml(CHYTAPAY_LLM_INFO_URL),
      fetchHtml(CHYTAPAY_HOME_URL),
    ])

    const filas = parsearChytapay(llmHtml, homeHtml)

    if (!filas.length) {
      logMensaje(log, 'No se parsearon comisiones de Chytapay')
      return []
    }

    logMensaje(log, 'Comisiones Chytapay extraídas', { filas: filas.length })
    return filas
  } catch (error) {
    logError(log, error)
    return []
  }
}
