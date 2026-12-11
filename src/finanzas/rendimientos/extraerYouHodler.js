import { load } from 'cheerio'
import { format } from 'date-fns'
import axios from 'axios'
import { logGrupo, logError, logMensaje } from '@/log.js'

const log = logGrupo({
  fuente: 'extraerYouHodler',
  tipo: 'rendimientos',
})

export const YOUHODLER_URL = 'https://www.youhodler.ar/yield'

/**
 * Nivel publicado que se toma como referencia: es el de entrada al Programa
 * de Recompensas (depositar el equivalente a USD 100). Los niveles superiores
 * (Jumpstart, Silver, ..., VIP) pagan más pero dependen del volumen operado.
 */
export const YOUHODLER_NIVEL = 'basic'

export const YOUHODLER_MONEDAS = [
  'USDT',
  'USDC',
  'BTC',
  'ETH',
  'SOL',
  'BNB',
  'DOT',
  'AVAX',
  'POL',
]

/**
 * Une los fragmentos del payload RSC de Next.js (`self.__next_f.push`).
 *
 * @param {string} html
 * @returns {string}
 */
function extraerPayloadNext(html) {
  const $ = load(html)
  let payload = ''

  $('script').each((_, el) => {
    const codigo = $(el).html() || ''
    const coincidencia = codigo.match(
      /^\s*self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)\s*;?\s*$/s,
    )

    if (coincidencia) {
      try {
        payload += JSON.parse(coincidencia[1])
      } catch {
        // Fragmento con formato inesperado: lo ignoramos.
      }
    }
  })

  return payload
}

/**
 * Lee el arreglo `tiers` (niveles con sus tasas por activo) del payload RSC.
 *
 * @param {string} payload
 * @returns {Array<object>|null}
 */
function extraerNiveles(payload) {
  const clave = '"tiers":['
  const inicio = payload.indexOf(clave)

  if (inicio === -1) {
    return null
  }

  const desde = inicio + clave.length - 1
  let profundidad = 0
  let enString = false

  for (let i = desde; i < payload.length; i++) {
    const caracter = payload[i]

    if (enString) {
      if (caracter === '\\') {
        i++
      } else if (caracter === '"') {
        enString = false
      }
      continue
    }

    if (caracter === '"') {
      enString = true
    } else if (caracter === '[' || caracter === '{') {
      profundidad++
    } else if (caracter === ']' || caracter === '}') {
      profundidad--

      if (profundidad === 0) {
        try {
          return JSON.parse(payload.slice(desde, i + 1))
        } catch {
          return null
        }
      }
    }
  }

  return null
}

/**
 * Las monedas repetidas en otros niveles vienen como referencias RSC
 * (`$43:...:tiers:0:coins:5:coin`) a la primera aparición.
 */
function resolverSimbolo(coin, niveles) {
  if (coin && typeof coin === 'object') {
    return coin.symbol || null
  }

  if (typeof coin !== 'string') {
    return null
  }

  const ref = coin.match(/tiers:(\d+):coins:(\d+):coin$/)

  if (!ref) {
    return null
  }

  const original = niveles[Number(ref[1])]?.coins?.[Number(ref[2])]?.coin

  return original && typeof original === 'object' ? original.symbol : null
}

/**
 * Devuelve las tasas anuales (%) por moneda del nivel indicado.
 *
 * @param {string} html
 * @param {string} [nivel]
 * @returns {Record<string, number>}
 */
export function parsearTasasYouHodler(html, nivel = YOUHODLER_NIVEL) {
  const niveles = extraerNiveles(extraerPayloadNext(html))
  const tasas = {}

  if (Array.isArray(niveles)) {
    const elegido = niveles.find(n => n?.key === nivel)

    for (const item of elegido?.coins || []) {
      const simbolo = resolverSimbolo(item?.coin, niveles)
      const tasa = Number(item?.ratePct)

      if (simbolo && Number.isFinite(tasa) && tasa >= 0) {
        tasas[simbolo.toUpperCase()] = Number(tasa.toFixed(2))
      }
    }
  }

  if (Object.keys(tasas).length > 0) {
    return tasas
  }

  // Fallback: el panel del nivel Basic se renderiza en el HTML como
  // "USDT 10 % p.a.".
  if (nivel !== YOUHODLER_NIVEL) {
    return tasas
  }

  const texto = load(html)('body').text().replace(/\s+/g, ' ')
  const patron = /\b([A-Z0-9]{2,10}) (\d+(?:[.,]\d+)?) ?% p\.a\./g

  for (const [, simbolo, valor] of texto.matchAll(patron)) {
    if (!(simbolo in tasas)) {
      tasas[simbolo] = Number(Number(valor.replace(',', '.')).toFixed(2))
    }
  }

  return tasas
}

export async function extraerYouHodler() {
  try {
    const respuesta = await axios.get(YOUHODLER_URL, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36',
      },
    })

    const tasas = parsearTasasYouHodler(respuesta.data)
    const fecha = format(new Date(), 'yyyy-MM-dd')

    const items = YOUHODLER_MONEDAS.filter(moneda => moneda in tasas).map(
      moneda => ({
        moneda,
        apy: tasas[moneda],
        fecha,
      }),
    )

    if (items.length === 0) {
      logMensaje(log, 'No se pudieron encontrar tasas de YouHodler')
    }

    return items
  } catch (error) {
    logError(log, error)
    return []
  }
}
