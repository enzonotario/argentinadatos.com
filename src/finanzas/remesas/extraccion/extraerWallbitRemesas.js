import { normalizarRemesa } from '@/finanzas/remesas/extraccion/extraerRemesas.js'

function exigir(texto, fragmento) {
  if (!texto.toLowerCase().includes(fragmento.toLowerCase())) {
    throw new Error(`Fuente oficial sin "${fragmento}"`)
  }
}

export function mapearWallbitRemesas(texto) {
  exigir(texto, 'Cuenta a tu nombre en Estados Unidos')
  exigir(texto, 'Depósitos sin costo en USD, EUR, USDC, USDT, SWIFT')
  exigir(
    texto,
    'Recibir dinero Por ACH, Wire, moneda local, USDC o USDT. 0 USD',
  )
  exigir(texto, 'Tarjeta Visa Platinum')
  exigir(texto, '12.000 activos')
  exigir(texto, 'Classic 0 USD al mes')
  exigir(texto, 'Emitir tu tarjeta virtual (pago único) 5 USD')
  exigir(texto, 'Pagar con tarjeta en dólares 0 USD')
  exigir(texto, 'se aplica un 2% por la conversión')
  exigir(texto, 'Retiro a moneda local Tipo de cambio')
  exigir(texto, 'cargo fijo adicional de 0.35 USD por transacción')
  exigir(texto, 'cargo por inactividad es de 2 USD al mes')

  const apy = texto.match(/(\d+\.\d+)% APY variable en tu saldo/i)?.[1]

  if (!apy) {
    throw new Error('Fuente oficial sin el APY del plan Classic')
  }

  return normalizarRemesa({
    compania: 'wallbit',
    cuentaPropia: true,
    moneda: 'FIAT',
    inversiones: true,
    tarjetaUsa: true,
    costoRecibirPagos: '0',
    costoMantenimientoTarjeta: '0 USD',
    costoTarjeta: '0%',
    retiroArs: 'FX',
    metodosRecepcion: ['ACH', 'Wire', 'SWIFT'],
    detalles: {
      costoRecibirPagos:
        'Depósitos ACH, Wire, SWIFT, moneda local, USDC y USDT sin costo en todos los planes.',
      costoMantenimientoTarjeta:
        'Plan Classic: 0 USD/mes. Emisión de tarjeta virtual: 5 USD, pago único. Cargo por inactividad: 2 USD/mes desde el tercer mes seguido sin movimientos, con saldo menor a 500 USD y sin inversiones.',
      costoTarjeta: 'Uso en USD: 0 USD. En otra moneda: 2% por la conversión.',
      retiroArs:
        'Retiro a moneda local al tipo de cambio estándar en el plan Classic. En algunos países hay 0,35 USD fijos por transacción.',
      tarjetaUsa: 'Tarjeta Visa Platinum de la cuenta en Estados Unidos.',
      inversiones: `Plan Classic: ${apy.replace('.', ',')}% APY variable sobre el saldo y más de 12.000 activos para invertir.`,
    },
  })
}

export const fuenteWallbitRemesas = {
  nombre: 'wallbit',
  url: 'https://www.wallbit.io/es/pricing',
  mapear: mapearWallbitRemesas,
}
