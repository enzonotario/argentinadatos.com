import { logMensaje } from '@/log.js'
import { htmlATexto } from '@/finanzas/remesas/extraccion/extraerRemesasDirectas.js'
import { normalizarRemesa } from '@/finanzas/remesas/extraccion/extraerRemesas.js'
import { enriquecerRemesaConCalificaciones } from '@/finanzas/remesas/extraccion/stores/obtenerCalificacionesAppStores.js'

const FUENTES_ASTROPAY_REMESAS = [
  {
    nombre: 'tarjetas',
    url: 'https://www.astropay.com/es/tarjetas',
  },
  {
    nombre: 'astrorewards',
    url: 'https://www.astropay.com/es/rest-of-the-world/earnings-global',
  },
  {
    nombre: 'cuenta-usd',
    url: 'https://www.astropay.com/es/rest-of-the-world/usd-accounts',
  },
]

function exigir(texto, fragmento) {
  if (!texto.toLowerCase().includes(fragmento.toLowerCase())) {
    throw new Error(`Fuente oficial sin "${fragmento}"`)
  }
}

export function mapearAstropayRemesas(texto) {
  exigir(texto, 'Emitida en el exterior')
  exigir(texto, 'sin costo')
  exigir(texto, 'Sin costo de procesamiento cuando comprás en pesos')
  exigir(texto, 'Conversión automática al mejor tipo de cambio disponible')
  exigir(texto, 'gain Rewards')
  exigir(texto, 'Be a resident of Brazil, Peru, Argentina')
  exigir(texto, 'no es una cuenta personal')
  exigir(texto, 'ACH')
  exigir(texto, 'no recibirá intereses')

  return normalizarRemesa({
    compania: 'AstroPay',
    cuentaPropia: false,
    moneda: 'FIAT',
    inversiones: true,
    tarjetaUsa: true,
    costoRecibirPagos: null,
    costoMantenimientoTarjeta: null,
    costoTarjeta: null,
    retiroArs: null,
    metodosRecepcion: ['ACH', 'Wire', 'SWIFT'],
    detalles: {
      cuentaPropia:
        'AstroPay da instrucciones ACH, SWIFT o Wire a nombre del usuario. La cuenta en USD no es una cuenta personal: es una cuenta FBO agrupada.',
      costoRecibirPagos:
        'Las páginas oficiales no publican un porcentaje fijo por recibir ACH, SWIFT o Wire. Las comisiones de transferencia pueden variar y se muestran en la app.',
      costoMantenimientoTarjeta:
        'La tarjeta virtual se emite sin costo. Las páginas oficiales disponibles no publican el costo de mantenimiento.',
      costoTarjeta:
        'AstroCard: sin costo de procesamiento en compras en pesos. AstroCard Global: conversión automática al tipo de cambio de AstroPay. No publican un porcentaje fijo.',
      retiroArs:
        'Un retiro bancario en una moneda distinta de USD se convierte al tipo de cambio de la app, a costo del usuario. No publican un porcentaje fijo.',
      tarjetaUsa: 'AstroCard Global, emitida en el exterior.',
      inversiones:
        'AstroRewards suma recompensas sobre el saldo en USD a residentes en Argentina que lo activan. La tasa la publica la app y puede cambiar. No son intereses.',
    },
  })
}

async function obtenerTexto(url) {
  const respuesta = await fetch(url, {
    redirect: 'follow',
    headers: {
      'user-agent': 'Mozilla/5.0 (compatible; ArgentinaDatos/1.0)',
      accept: 'text/html',
    },
  })

  if (!respuesta.ok) {
    throw new Error(
      `Error al obtener ${url}: ${respuesta.status} ${respuesta.statusText}`,
    )
  }

  return htmlATexto(await respuesta.text())
}

export async function extraerAstropayRemesas(log) {
  const textos = await Promise.all(
    FUENTES_ASTROPAY_REMESAS.map(async fuente => {
      logMensaje(log, `Fuente oficial: astropay ${fuente.nombre}`, {
        url: fuente.url,
      })

      return obtenerTexto(fuente.url)
    }),
  )

  return enriquecerRemesaConCalificaciones(
    log,
    mapearAstropayRemesas(textos.join('\n')),
  )
}
