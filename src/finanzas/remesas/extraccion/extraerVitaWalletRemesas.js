import { normalizarRemesa } from '@/finanzas/remesas/extraccion/extraerRemesas.js'

function exigir(texto, fragmento) {
  if (!texto.toLowerCase().includes(fragmento.toLowerCase())) {
    throw new Error(`Fuente oficial sin "${fragmento}"`)
  }
}

export function mapearVitaWalletRemesas(texto) {
  exigir(texto, 'datos bancarios a tu nombre en Estados Unidos')
  exigir(texto, 'ACH o Wire')
  exigir(texto, 'sin que Vita te cobre comisiones por recibirlos')
  exigir(texto, 'sin mantenimiento, cuota de manejo ni cargos por retiro')
  exigir(texto, 'va del 0,4% al 4%')
  exigir(texto, '2.500 USD')
  exigir(texto, 'no usa la red SWIFT')

  return normalizarRemesa({
    compania: 'vitawallet',
    cuentaPropia: true,
    moneda: 'FIAT',
    inversiones: false,
    tarjetaUsa: false,
    costoRecibirPagos: '0',
    costoMantenimientoTarjeta: null,
    costoTarjeta: null,
    retiroArs: 'FX',
    metodosRecepcion: ['ACH', 'Wire'],
    detalles: {
      cuentaPropia:
        'Datos bancarios en Estados Unidos (número de cuenta y de ruta) a tu nombre.',
      costoRecibirPagos:
        'ACH o wire sin comisión de Vita. La plataforma que paga puede aplicar sus propios cargos. Límite de 2.500 USD por mes para personas en Argentina.',
      tarjetaUsa:
        'Vita Card en Argentina es una Visa virtual que procesa las compras en pesos argentinos; no es una tarjeta emitida en Estados Unidos.',
      retiroArs:
        'Sin cargo por retiro. La comisión por cambio de moneda, del 0,4% al 4%, está incluida en la cotización.',
    },
  })
}

export const fuenteVitaWalletRemesas = {
  nombre: 'vitawallet',
  url: 'https://vitawallet.io/blog/transferencias-a-argentina/como-recibir-dinero-en-argentina-desde-el-extranjero',
  mapear: mapearVitaWalletRemesas,
}
