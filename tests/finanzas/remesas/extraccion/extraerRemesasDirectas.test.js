import { beforeAll, describe, expect, it } from 'vitest'
import { logGrupo } from '@/log.js'
import {
  extraerAstropayRemesas,
  mapearAstropayRemesas,
} from '@/finanzas/remesas/extraccion/extraerAstropayRemesas.js'
import {
  detectarCuentaPropiaGlobal66,
  extraerGlobal66Remesas,
  mapearGlobal66Remesas,
} from '@/finanzas/remesas/extraccion/extraerGlobal66Remesas.js'
import {
  extraerLemonRemesas,
  mapearLemonRemesas,
} from '@/finanzas/remesas/extraccion/extraerLemonRemesas.js'
import {
  extraerArqRemesas,
  mapearArqRemesas,
} from '@/finanzas/remesas/extraccion/extraerArqRemesas.js'
import { mapearGrabrfiRemesas } from '@/finanzas/remesas/extraccion/extraerGrabrfiRemesas.js'
import { mapearLbFinanzasRemesas } from '@/finanzas/remesas/extraccion/extraerLbFinanzasRemesas.js'
import { mapearPayoneerRemesas } from '@/finanzas/remesas/extraccion/extraerPayoneerRemesas.js'
import { mapearPeanutRemesas } from '@/finanzas/remesas/extraccion/extraerPeanutRemesas.js'
import { mapearTakenosRemesas } from '@/finanzas/remesas/extraccion/extraerTakenosRemesas.js'
import { mapearVitaWalletRemesas } from '@/finanzas/remesas/extraccion/extraerVitaWalletRemesas.js'
import { mapearWallbitRemesas } from '@/finanzas/remesas/extraccion/extraerWallbitRemesas.js'
import { mapearWiseRemesas } from '@/finanzas/remesas/extraccion/extraerWiseRemesas.js'
import {
  extraerFuentesDirectasRemesas,
  htmlATexto,
} from '@/finanzas/remesas/extraccion/extraerRemesasDirectas.js'
import { reemplazarRemesa } from '@/finanzas/remesas/extraccion/extraerRemesas.js'

const WALLBIT = `
Cuenta a tu nombre en Estados Unidos Depósitos sin costo en USD, EUR, USDC, USDT, SWIFT y moneda local
3.00% APY variable en tu saldo Más de 12.000 activos para invertir Tarjeta Visa Platinum para pagar en más de 150 países
3.35% APY variable en tu saldo
Classic 0 USD al mes Cuenta y tarjeta Abrir tu cuenta 0 USD Recibir dinero Por ACH, Wire, moneda local, USDC o USDT. 0 USD
Emitir tu tarjeta virtual (pago único) 5 USD Pagar con tarjeta en dólares 0 USD
En otra moneda se aplica un 2% por la conversión. 2%
Retiro a moneda local Tipo de cambio, en todos los países Estándar
En algunos países puede haber un cargo fijo adicional de 0.35 USD por transacción.
El cargo por inactividad es de 2 USD al mes y solo se cobra desde el tercer mes seguido sin movimientos.
`

const TAKENOS = `
Recibir transferencias ACH en USD son totalmente gratis.
Wire Transfer en USD tiene un costo de 25 USD.
Gastos con la TakeCard: se aplica una comisión del 1% por cada transacción.
Saldo en USD Digital. Retiros en pesos argentinos (ARS) son totalmente gratuitos.
Inversiones
`

const GRABRFI = `
Same-day incoming ACH $0. Standard incoming ACH $0.
Monthly maintenance $0.
US domestic incoming wire $15.
Foreign transaction fee (purchases in the United States) Free.
Foreign transaction fee (purchases outside the United States) 1.5%.
Withdrawals to local currency. Argentina $5.
held as digital dollars (USDB or USDC).
Prepaid Debit Visa Card is issued by Lead Bank.
Boost earnings are not interest, yield or investment returns.
`

const WISE = `
Receiving domestic payments (non-Swift / non-wire) Receive AUD, CAD, EUR, GBP, USD Free.
Receiving USD wire and Swift payments Fixed fee per payment 6.11 USD.
`

const PAYONEER = `
Via a receiving account in a currency that is not your local currency 1% (minimum fee of 1.00 USD or equivalent).
From a payer using ACH bank debit (US only) 1%.
Annual card fee 29.95 USD.
Card purchases without currency conversion Up to 1.8%.
Card transactions with currency conversion Up to 3.5%.
To a bank account in the recipient's local currency 1.2% – 4%.
`

const LB_FINANZAS = `
Abrí tu cuenta en dólares en EE.UU. con LB a través de Zenus Bank.
Costo de apertura $15 USDT.
Costo de depósito o retiro ACH 0.5% + 5 USD.
Costo de depósito o retiro Wire 0.5% + 35 USD.
Cambio a ARS Dolar crypto. Cambio a USDC 0.75%.
Recibí rendimientos por tu saldo en dólares.
La cuenta tiene un costo de apertura de 15 USDT anuales. No hay costos de mantenimiento.
`

const PEANUT = `
USD bank deposit or ACH withdrawal No Peanut fee ($0).
A wire deposit has no Peanut fee in USD.
Your own account details (USD, EUR, GBP, MXN) Free to open and keep.
USDC or USDT deposit Peanut covers deposit processing ($0).
Issuance and top-ups are free, with no monthly or annual fee.
Same-currency purchases have no added fee.
Cross-currency purchases use the Visa exchange rate plus the 1% Visa International Service Assessment.
`

const VITA_WALLET = `
Recibís datos bancarios a tu nombre en Estados Unidos.
Te pagan por ACH o Wire, sin que Vita te cobre comisiones por recibirlos.
La cuenta es sin mantenimiento, cuota de manejo ni cargos por retiro.
La comisión por cambio de moneda va del 0,4% al 4%.
El límite mensual es de 2.500 USD. Vita no usa la red SWIFT.
`

const ARQ = `
This article refers to costs for customers with residence address in Argentina.
3 USDs fee when depositing funds from US dollar accounts.
Virtual ARQ: Get your virtual card without any charge.
Deposits and transfers in local currencies without fees.
International purchases in Argentine pesos: 5% commission.
ATM withdrawals: 1% commission.
Global card: $2.99 USDs. Local card: $2,000.00 ARS.
It is a card issued outside Argentina.
Local card: Card issued in Argentina.
Beneficiary name: Your name. Bank name: Lead Bank. Type of account: Checking account.
you get your own US account details. Transaction cost: $3 USD to receive, $3 USD to send by ACH and $5 USD to send by Wire.
Maintain your digital dollars and earn rewards at no additional cost.
`

describe('mapear remesas desde fuente oficial', () => {
  it('lee Wallbit desde la página de precios', () => {
    const remesa = mapearWallbitRemesas(WALLBIT)

    expect(remesa).toMatchObject({
      compania: 'wallbit',
      cuentaPropia: true,
      moneda: 'FIAT',
      inversiones: true,
      tarjetaUsa: true,
      costoRecibirPagos: '0',
      costoTarjeta: '0%',
      retiroArs: 'FX',
      metodosRecepcion: ['ACH', 'Wire', 'SWIFT'],
    })
    expect(remesa.detalles.inversiones).toContain('3,00% APY')
  })

  it('lee Takenos desde el blog de comisiones', () => {
    const remesa = mapearTakenosRemesas(TAKENOS)

    expect(remesa).toMatchObject({
      compania: 'takenos',
      moneda: 'CRIPTO',
      costoRecibirPagos: '0',
      costoTarjeta: '1%',
      retiroArs: '0',
    })
    expect(remesa.detalles.costoRecibirPagos).toContain('25 USD')
  })

  it('lee GrabrFi desde el schedule de fees', () => {
    expect(mapearGrabrfiRemesas(GRABRFI)).toMatchObject({
      compania: 'grabrfi',
      moneda: 'CRIPTO',
      tarjetaUsa: true,
      costoRecibirPagos: '0',
      costoTarjeta: '0%',
      retiroArs: '5 USD',
      inversiones: false,
    })
  })

  it('lee Wise: ACH gratis y wire 6,11 USD', () => {
    const remesa = mapearWiseRemesas(WISE)

    expect(remesa).toMatchObject({
      compania: 'wise',
      cuentaPropia: false,
      tarjetaUsa: false,
      costoRecibirPagos: '0',
      retiroArs: null,
    })
    expect(remesa.detalles.costoRecibirPagos).toContain('6,11 USD')
  })

  it('lee Payoneer desde la página de pricing', () => {
    expect(mapearPayoneerRemesas(PAYONEER)).toMatchObject({
      compania: 'payoneer',
      costoRecibirPagos: '1%',
      costoMantenimientoTarjeta: '29.95 USD',
      costoTarjeta: '1.8% a 3.5%',
      retiroArs: '1.2% a 4%',
      tarjetaUsa: false,
    })
  })

  it('lee LB Finanzas desde la página de cuenta en EE.UU.', () => {
    const remesa = mapearLbFinanzasRemesas(LB_FINANZAS)

    expect(remesa).toMatchObject({
      compania: 'lbfinanzas',
      cuentaPropia: true,
      moneda: 'FIAT',
      inversiones: true,
      tarjetaUsa: false,
      costoRecibirPagos: '0.5% + 5 USD',
      retiroArs: 'FX',
      metodosRecepcion: ['ACH', 'Wire', 'SWIFT'],
    })
    expect(remesa.detalles.costoRecibirPagos).toContain('35 USD')
    expect(remesa.detalles.cuentaPropia).toContain('Zenus Bank')
  })

  it('lee Peanut desde la página de pricing', () => {
    const remesa = mapearPeanutRemesas(PEANUT)

    expect(remesa).toMatchObject({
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
    })
    expect(remesa.detalles.moneda).toContain('USDC')
    expect(remesa.detalles.costoTarjeta).toContain('Visa')
  })

  it('lee Vita Wallet desde el blog de transferencias a Argentina', () => {
    const remesa = mapearVitaWalletRemesas(VITA_WALLET)

    expect(remesa).toMatchObject({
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
    })
    expect(remesa.detalles.costoRecibirPagos).toContain('2.500 USD')
    expect(remesa.detalles.retiroArs).toContain('0,4% al 4%')
  })

  it('falla si Vita Wallet deja de publicar que recibir es sin comisión', () => {
    const fragmento = 'sin que Vita te cobre comisiones por recibirlos'

    expect(() =>
      mapearVitaWalletRemesas(VITA_WALLET.replace(fragmento, '')),
    ).toThrow(fragmento)
  })

  it('lee AstroPay desde tarjetas, AstroRewards y cuenta USD', () => {
    const remesa = mapearAstropayRemesas(`
      Tu tarjeta virtual lista en minutos y sin costo.
      AstroCard Global. Emitida en el exterior.
      Sin costo de procesamiento cuando comprás en pesos.
      Conversión automática al mejor tipo de cambio disponible.
      AstroRewards allows Users to gain Rewards over the amounts held in USD.
      Be a resident of Brazil, Peru, Argentina, Mexico or Colombia.
      Esta cuenta no es una cuenta personal a nombre del usuario.
      Recibir fondos a través de ACH, SWIFT o Wire.
      Usted no recibirá intereses.
    `)

    expect(remesa).toMatchObject({
      compania: 'AstroPay',
      cuentaPropia: false,
      moneda: 'FIAT',
      inversiones: true,
      tarjetaUsa: true,
      costoRecibirPagos: null,
      costoMantenimientoTarjeta: null,
      costoTarjeta: null,
      retiroArs: null,
    })
    expect(remesa.detalles.cuentaPropia).toContain('FBO')
    expect(remesa.detalles.costoRecibirPagos).toContain('no publican')
  })

  it('lee Global66 y marca cuentaPropia desde /ar/freelancers/', () => {
    const texto = `
      Sin conversiones automáticas ni recargos por moneda extranjera.
      Es una tarjeta digital y global.
      Las transferencias ACH son gratuitas.
      Wire y SWIFT tienen un costo fijo de recepción de $10 USD.
      Tu Smart Card no tiene comisiones de mantenimiento si realizás al menos una compra al mes.
      Sin cargos ocultos por compras internacionales.
      En Argentina, la tarjeta está disponible exclusivamente en formato virtual.
      Tu cuenta en dólares funciona como una cuenta bancaria en USD (tipo Checking).
      Sin costos de mantención.
      Recepción gratuita.
      Rendimiento de hasta 6% anual.
      Te damos un número de cuenta en Estados Unidos y Europa a tu nombre.
      Al abrir tu cuenta, te damos datos bancarios locales a tu nombre (Routing Number y Account Number para USA, e IBAN para Europa).
    `

    expect(detectarCuentaPropiaGlobal66(texto)).toBe(true)

    const remesa = mapearGlobal66Remesas(texto)

    expect(remesa).toMatchObject({
      compania: 'Global66',
      cuentaPropia: true,
      moneda: 'FIAT',
      inversiones: true,
      tarjetaUsa: true,
      costoRecibirPagos: '0',
      costoMantenimientoTarjeta: '0 si hay 1 compra al mes',
      costoTarjeta: '0',
      retiroArs: null,
    })
    expect(remesa.detalles.cuentaPropia).toContain('freelancers')
    expect(remesa.detalles.cuentaPropia).toContain('a tu nombre')
    expect(remesa.detalles.costoRecibirPagos).toContain('10 USD')
  })

  it('no marca cuentaPropia Global66 sin claim a tu nombre', () => {
    expect(
      detectarCuentaPropiaGlobal66(
        'Cuenta tipo Checking con Routing Number y Account Number.',
      ),
    ).toBe(false)
  })

  it('lee Lemon desde el centro de ayuda', () => {
    const remesa = mapearLemonRemesas(`
      La tarjeta virtual no tiene costo de solicitud ni de mantenimiento. Es gratis.
      La tarjeta física está incluida en tu suscripción a Fresh.
      ACH domésticas e internacionales Comisión: 1% del monto depositado, con un mínimo de 2 USD.
      Wires domésticos Comisión: 1% del monto depositado, con un mínimo de 2 USD, más 12 USD fijos.
      No hay un monto mínimo de depósito, pero tené en cuenta la comisión.
      No serás el titular de una cuenta bancaria.
      Bridge requiere un costo de apertura de 3 USD para abrir la cuenta virtual.
      Los pagos no están alcanzados por el impuesto de ganancias del 30%.
      Todo tu saldo en Dólar Digital genera rendimientos, sin tope.
      Retiros en pesos 0,00 ARS.
      Desde USDt los consumos se procesan 1 a 1 vs USD.
      Desde otra crypto se aplica una comisión de 0.3%.
      Desde ARS se aplica una comisión de 0.5%.
      En este caso la compra de USDt será a un valor 3.5% superior.
    `)

    expect(remesa).toMatchObject({
      compania: 'Lemon',
      cuentaPropia: false,
      moneda: 'CRIPTO',
      inversiones: true,
      tarjetaUsa: false,
      costoRecibirPagos: '1%',
      costoMantenimientoTarjeta: '0',
      costoTarjeta: '0',
      retiroArs: '0',
    })
    expect(remesa.detalles.cuentaPropia).toContain('Lead Bank')
    expect(remesa.detalles.costoRecibirPagos).toContain('12 USD')
  })

  it('lee ARQ desde las páginas de Argentina', () => {
    expect(mapearArqRemesas(ARQ)).toMatchObject({
      compania: 'arq',
      cuentaPropia: true,
      moneda: 'CRIPTO',
      inversiones: true,
      tarjetaUsa: true,
      costoRecibirPagos: '3 USD',
      costoMantenimientoTarjeta: '0 USD',
      costoTarjeta: '0%',
      retiroArs: '0',
    })
  })

  it('limpia HTML antes de buscar frases', () => {
    const texto = htmlATexto(
      '<script>ignore 6.11 USD</script><p>Receiving domestic payments USD Free</p>',
    )

    expect(texto).not.toContain('ignore')
    expect(texto).toContain('Receiving domestic payments')
  })

  it('reemplaza la fila de Dolarito si la fuente oficial responde', () => {
    const remesas = [
      { compania: 'wise', costoRecibirPagos: '6,11 USD' },
      { compania: 'airtm', costoRecibirPagos: '0' },
    ]

    reemplazarRemesa(remesas, mapearWiseRemesas(WISE))

    expect(remesas).toHaveLength(2)
    expect(remesas[0].costoRecibirPagos).toBe('0')
    expect(remesas[1].compania).toBe('airtm')
  })
})

const tieneFirecrawl =
  Boolean(import.meta.env.VITE_FIRECRAWL_API_KEY) &&
  Boolean(import.meta.env.VITE_FIRECRAWL_BASE_URL)

describe('fuentes oficiales vivas', () => {
  const log = logGrupo({ fuente: 'test', tipo: 'extraccion' })
  let resultados = []

  beforeAll(async () => {
    resultados = await extraerFuentesDirectasRemesas(log)
  }, 60000)

  function remesaViva(nombre) {
    const fallo = resultados.find(item => !item.ok && item.nombre === nombre)

    if (fallo) throw fallo.error

    return resultados.find(item => item.remesa?.compania === nombre)?.remesa
  }

  it('Wallbit', () => {
    const remesa = remesaViva('wallbit')
    expect(remesa.costoRecibirPagos).toBe('0')
    expect(remesa.metodosRecepcion).toEqual(['ACH', 'Wire', 'SWIFT'])
  })

  it('Takenos', () => {
    const remesa = remesaViva('takenos')
    expect(remesa.costoTarjeta).toBe('1%')
    expect(remesa.detalles.costoRecibirPagos).toContain('25 USD')
    expect(remesa.metodosRecepcion).toEqual(['ACH', 'Wire'])
  })

  it('GrabrFi', () => {
    expect(remesaViva('grabrfi').retiroArs).toBe('5 USD')
  })

  it('Wise', () => {
    const remesa = remesaViva('wise')
    expect(remesa.costoRecibirPagos).toBe('0')
    expect(remesa.detalles.costoRecibirPagos).toContain('6,11 USD')
    expect(remesa.metodosRecepcion).toEqual(['ACH', 'Wire', 'SWIFT'])
  })

  it.skipIf(!tieneFirecrawl)('Payoneer', () => {
    expect(remesaViva('payoneer').costoRecibirPagos).toBe('1%')
  })

  it('LB Finanzas', () => {
    const remesa = remesaViva('lbfinanzas')
    expect(remesa.costoRecibirPagos).toBe('0.5% + 5 USD')
    expect(remesa.cuentaPropia).toBe(true)
    expect(remesa.detalles.costoRecibirPagos).toContain('35 USD')
    expect(remesa.metodosRecepcion).toEqual(['ACH', 'Wire', 'SWIFT'])
  })

  it('Peanut', () => {
    const remesa = remesaViva('peanut')
    expect(remesa.costoRecibirPagos).toBe('0')
    expect(remesa.moneda).toBe('CRIPTO')
    expect(remesa.metodosRecepcion).toEqual(['ACH', 'Wire'])
    expect(remesa.costoTarjeta).toBe('0% / Visa + 1%')
  })

  it('Vita Wallet', () => {
    const remesa = remesaViva('vitawallet')
    expect(remesa.costoRecibirPagos).toBe('0')
    expect(remesa.moneda).toBe('FIAT')
    expect(remesa.metodosRecepcion).toEqual(['ACH', 'Wire'])
    expect(remesa.retiroArs).toBe('FX')
  })

  it('ARQ', async () => {
    const remesa = await extraerArqRemesas(log)
    expect(remesa.costoRecibirPagos).toBe('3 USD')
    expect(remesa.metodosRecepcion).toEqual(['ACH', 'Wire'])
  }, 60000)

  it('AstroPay', async () => {
    const remesa = await extraerAstropayRemesas(log)
    expect(remesa.inversiones).toBe(true)
    expect(remesa.metodosRecepcion).toEqual(['ACH', 'Wire', 'SWIFT'])
  }, 60000)

  it('Global66', async () => {
    const remesa = await extraerGlobal66Remesas(log)
    expect(remesa.cuentaPropia).toBe(true)
    expect(remesa.costoRecibirPagos).toBe('0')
  }, 60000)

  it('Lemon', async () => {
    const remesa = await extraerLemonRemesas(log)
    expect(remesa.costoRecibirPagos).toBe('1%')
    expect(remesa.detalles.costoRecibirPagos).toContain('12 USD')
  }, 60000)
})
