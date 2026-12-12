import { normalizarRemesa } from '@/finanzas/remesas/extraccion/extraerRemesas.js'

function exigir(texto, fragmento) {
  if (!texto.toLowerCase().includes(fragmento.toLowerCase())) {
    throw new Error(`Fuente oficial sin "${fragmento}"`)
  }
}

export function mapearPeanutRemesas(texto) {
  exigir(texto, 'USD bank deposit')
  exigir(texto, 'wire deposit has no Peanut fee')
  exigir(texto, 'Your own account details')
  exigir(texto, 'USDC')
  exigir(texto, 'Issuance and top-ups are free')
  exigir(texto, 'no monthly or annual fee')
  exigir(texto, 'Visa exchange rate plus the 1%')
  exigir(texto, 'Same-currency purchases have no added fee')

  return normalizarRemesa({
    compania: 'peanut',
    cuentaPropia: true,
    moneda: 'CRIPTO',
    inversiones: false,
    tarjetaUsa: true,
    costoRecibirPagos: '0',
    costoMantenimientoTarjeta: '0 USD',
    costoTarjeta: '0% / Visa + 1%',
    retiroArs: 'FX',
    metodosRecepcion: ['ACH', 'Wire'],
    detalles: {
      cuentaPropia:
        'Cuenta USD a tu nombre. Peanut no es un banco; el saldo se mantiene en USDC.',
      moneda: 'El saldo de la cuenta se mantiene en USDC.',
      costoRecibirPagos:
        'Depósitos ACH y wire en USD sin comisión Peanut. El banco emisor puede cobrar por su lado.',
      costoMantenimientoTarjeta:
        'Tarjeta virtual Visa: sin costo de emisión ni fee mensual o anual.',
      costoTarjeta:
        'Compras en USD: 0%. Otras monedas: tipo de cambio Visa + 1% (Visa International Service Assessment).',
      retiroArs:
        'Sin comisión Peanut al retirar a ARS; el costo está incluido en la cotización FX.',
      tarjetaUsa: 'Peanut Card: tarjeta virtual Visa en dólares.',
    },
  })
}

export const fuentePeanutRemesas = {
  nombre: 'peanut',
  url: 'https://peanut.me/en/pricing',
  mapear: mapearPeanutRemesas,
}
