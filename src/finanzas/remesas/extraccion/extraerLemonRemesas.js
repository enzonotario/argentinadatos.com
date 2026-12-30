import { logMensaje } from '@/log.js'
import { htmlATexto } from '@/finanzas/remesas/extraccion/extraerRemesasDirectas.js'
import { normalizarRemesa } from '@/finanzas/remesas/extraccion/extraerRemesas.js'
import { enriquecerRemesaConCalificaciones } from '@/finanzas/remesas/extraccion/stores/obtenerCalificacionesAppStores.js'

const FUENTES_LEMON_REMESAS = [
  {
    nombre: 'tarjeta',
    url: 'https://help.lemon.me/es/articles/5680366-existe-un-costo-de-solicitud-o-de-mantenimiento',
  },
  {
    nombre: 'comision',
    url: 'https://help.lemon.me/es/articles/9368802-cual-es-la-comision-y-como-calcularla',
  },
  {
    nombre: 'bridge',
    url: 'https://help.lemon.me/es/articles/9368819-que-tipo-de-cuentas-provee-bridge',
  },
  {
    nombre: 'apertura',
    url: 'https://help.lemon.me/es/articles/9369132-como-funciona-el-costo-de-apertura-de-cuenta',
  },
  {
    nombre: 'rendimientos',
    url: 'https://help.lemon.me/es/articles/15449695-cuanto-voy-a-generar-con-los-rendimientos-existen-limites',
  },
  {
    nombre: 'retiros',
    url: 'https://help.lemon.me/es/articles/5017589-cuanto-cobra-lemon-por-comprar-vender-o-transferir-crypto',
  },
  {
    nombre: 'consumos',
    url: 'https://help.lemon.me/es/articles/14669244-que-pasa-cuando-hago-consumos-en-moneda-extranjera',
  },
]

function exigir(texto, fragmento) {
  if (!texto.toLowerCase().includes(fragmento.toLowerCase())) {
    throw new Error(`Fuente oficial sin "${fragmento}"`)
  }
}

export function mapearLemonRemesas(texto) {
  exigir(
    texto,
    'La tarjeta virtual no tiene costo de solicitud ni de mantenimiento',
  )
  exigir(texto, 'La tarjeta física está incluida en tu suscripción a Fresh')
  exigir(texto, '1% del monto depositado, con un mínimo de 2 USD')
  exigir(texto, 'más 12 USD fijos')
  exigir(texto, 'No hay un monto mínimo de depósito')
  exigir(texto, 'no serás el titular de una cuenta bancaria')
  exigir(texto, 'costo de apertura de 3 USD')
  exigir(texto, 'genera rendimientos')
  exigir(texto, 'Retiros en pesos')
  exigir(texto, '0,00 ARS')
  exigir(texto, '1 a 1')
  exigir(texto, '0.3%')
  exigir(texto, '0.5%')
  exigir(texto, 'valor 3.5% superior')
  exigir(texto, 'no están alcanzados por el impuesto de ganancias del 30%')

  return normalizarRemesa({
    compania: 'Lemon',
    cuentaPropia: false,
    moneda: 'CRIPTO',
    inversiones: true,
    tarjetaUsa: false,
    costoRecibirPagos: '1%',
    costoMantenimientoTarjeta: '0',
    costoTarjeta: '0',
    retiroArs: '0',
    metodosRecepcion: ['ACH', 'Wire'],
    detalles: {
      cuentaPropia:
        'Bridge asigna una cuenta virtual en Lead Bank. Tenés el account number para depositar, pero no sos el titular de la cuenta bancaria. Abrirla cuesta 3 USD, en USDt o moneda local.',
      costoRecibirPagos:
        'ACH doméstica e internacional: 1% (mín. 2 USD), acreditado en USDt. Wire doméstica: 1% (mín. 2 USD) más 12 USD fijos. No hay monto mínimo de depósito.',
      costoMantenimientoTarjeta:
        'La tarjeta virtual no tiene costo de solicitud ni de mantenimiento. La física requiere la suscripción mensual paga a Fresh.',
      costoTarjeta:
        'Un consumo en moneda extranjera pagado con USDt se procesa 1 a 1 contra el USD. Desde otra crypto, 0,3%. Desde pesos, 0,5%, con la compra de USDt a un valor 3,5% superior al de la app.',
      retiroArs: 'Los retiros en pesos son 0,00 ARS.',
      tarjetaUsa:
        'La VISA Lemon Card no está emitida en EE.UU. Las compras internacionales no pagan la percepción del 30%.',
      inversiones:
        'El saldo en dólar digital (USDt) genera rendimientos, sin tope. La tasa la publica la app y puede cambiar.',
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

export async function extraerLemonRemesas(log) {
  const textos = await Promise.all(
    FUENTES_LEMON_REMESAS.map(async fuente => {
      logMensaje(log, `Fuente oficial: lemon ${fuente.nombre}`, {
        url: fuente.url,
      })

      return obtenerTexto(fuente.url)
    }),
  )

  return enriquecerRemesaConCalificaciones(
    log,
    mapearLemonRemesas(textos.join('\n')),
  )
}
