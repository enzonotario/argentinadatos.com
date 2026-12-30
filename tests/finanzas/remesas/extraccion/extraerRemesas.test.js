import { describe, expect, it } from 'vitest'
import { logGrupo } from '@/log.js'
import { extraerRemesas } from '@/finanzas/remesas/extraccion/extraerRemesas.js'
import { extraerCocosRemesas } from '@/finanzas/remesas/extraccion/extraerCocosRemesas.js'
import {
  extraerBeloRemesas,
  extraerPorcentajePrincipal,
  mapearBeloDesdeExtracciones,
  parsearComisionesBelo,
} from '@/finanzas/remesas/extraccion/extraerBeloRemesas.js'
import {
  extraerRipioRemesas,
  mapearRipioDesdeExtracciones,
} from '@/finanzas/remesas/extraccion/extraerRipioRemesas.js'
import { parsearCalificacionPlayStore } from '@/finanzas/remesas/extraccion/stores/playStore.js'
import {
  parsearAppStoreIdDesdeUrl,
  parsearCalificacionItunesLookup,
} from '@/finanzas/remesas/extraccion/stores/appStore.js'
import { obtenerCalificacionesAppStores } from '@/finanzas/remesas/extraccion/stores/obtenerCalificacionesAppStores.js'
import { CALIFICACIONES_APPS_REMESAS } from '@/finanzas/remesas/extraccion/stores/calificacionesAppsRemesas.js'

const tieneFirecrawl =
  Boolean(import.meta.env.VITE_FIRECRAWL_API_KEY) &&
  Boolean(import.meta.env.VITE_FIRECRAWL_BASE_URL)

describe('mapearBeloDesdeExtracciones', () => {
  it('fusiona tarjeta + cuenta USD + LUX priorizando fees reales', () => {
    const remesa = mapearBeloDesdeExtracciones([
      {
        fuente: 'tarjeta',
        datos: {
          compania: 'Belo',
          cuentaPropia: true,
          moneda: 'FIAT',
          inversiones: false,
          tarjetaUsa: true,
          costoRecibirPagos: 'No',
          costoMantenimientoTarjeta: 'No',
          costoTarjeta: 'Free',
          retiroArs: 'No',
          detalles: {
            tarjetaUsa: 'Emitida en exterior (belo LUX).',
            moneda: 'Acepta pesos, USD, USDT, USDC, BTC, y ETH.',
            costoMantenimientoTarjeta: 'No hay costo de mantenimiento mensual.',
          },
        },
      },
      {
        fuente: 'cuentaUsd',
        datos: {
          compania: 'Belo',
          cuentaPropia: true,
          moneda: 'FIAT',
          inversiones: false,
          tarjetaUsa: false,
          costoRecibirPagos: '0.5% de la transacción',
          costoMantenimientoTarjeta: '3 USD (apertura de cuenta)',
          costoTarjeta: null,
          retiroArs: null,
          detalles: {
            moneda: 'Dólares digitales (USDC) ingresan a la cuenta como saldo.',
            costoRecibirPagos:
              '0.5% para ACH y Wire (mínimos de 0.5 USD y 20 USD, respectivamente).',
            costoMantenimientoTarjeta:
              'Costo de apertura de cuenta en USD es 3 USD, activa por 1 año.',
          },
        },
      },
      {
        fuente: 'lux',
        datos: {
          compania: 'Belo',
          cuentaPropia: true,
          moneda: 'FIAT',
          inversiones: false,
          tarjetaUsa: true,
          costoRecibirPagos: 'No',
          costoMantenimientoTarjeta: '0 USD',
          costoTarjeta: '0 USD',
          retiroArs: '0 USD',
          detalles: {
            tarjetaUsa: 'Tarjeta emitida en el extranjero.',
            costoMantenimientoTarjeta:
              'No tiene cuota mensual ni de mantenimiento.',
          },
        },
      },
    ])

    expect(remesa).toMatchObject({
      compania: 'Belo',
      cuentaPropia: true,
      moneda: 'CRIPTO',
      inversiones: true,
      tarjetaUsa: true,
      costoRecibirPagos: '0.5%',
      costoMantenimientoTarjeta: '0 USD',
      retiroArs: '0',
    })

    expect(remesa.detalles?.costoRecibirPagos).toContain('ACH')
    expect(remesa.detalles?.tarjetaUsa?.toLowerCase()).toMatch(
      /lux|exterior|extranjero/,
    )
  })

  it('descarta detalles que repiten las instrucciones de extracción', () => {
    const remesa = mapearBeloDesdeExtracciones([
      {
        fuente: 'lux',
        datos: {
          detalles: {
            costoMantenimientoTarjeta: 'Costo mensual/mantenimiento',
            costoTarjeta: 'Costo de uso de tarjeta internacional',
            retiroArs: 'No especificado',
          },
        },
      },
    ])

    expect(remesa.detalles.costoMantenimientoTarjeta).toBeUndefined()
    expect(remesa.detalles.costoTarjeta).toBeUndefined()
    expect(remesa.detalles.retiroArs).not.toContain('especificado')
  })

  it('lee las comisiones fijas ACH y Wire del centro de ayuda', () => {
    const texto = `
      Transferencias ACH y FedNow Acreditación: entre 2 y 4 días hábiles.
      Comisión por depósito: 3 USD fijos por transacción.
      Transferencias Wire Acreditación: entre 2 y 4 días hábiles.
      Comisión por depósito: 20 USD fijos por transacción.
      Apertura de cuenta : Abrir tu cuenta en USD no tiene costo .
    `

    expect(parsearComisionesBelo(texto)).toEqual({
      costoRecibirPagos: '3 USD (ACH) / 20 USD (Wire)',
      detalle:
        'Comisión fija por transacción: 3 USD por ACH o FedNow y 20 USD por Wire. Abrir la cuenta en USD no tiene costo.',
    })
    expect(() => parsearComisionesBelo('sin datos')).toThrow('belo')
  })

  it('extrae porcentaje principal desde texto', () => {
    expect(extraerPorcentajePrincipal('0,5% de la transacción')).toBe('0.5%')
    expect(extraerPorcentajePrincipal('sin dato')).toBeNull()
  })

  it('parsea calificación de Play Store e iTunes Lookup', () => {
    expect(
      parsearCalificacionPlayStore(
        'aria-label="Calificación: 4.5 de cinco estrellas" "ratingValue":"4.545845985412598"',
      ),
    ).toBe(4.5)

    expect(
      parsearCalificacionPlayStore('"ratingValue":"4.545845985412598"'),
    ).toBe(4.55)

    expect(
      parsearCalificacionItunesLookup({
        results: [{ averageUserRating: 4.82521 }],
      }),
    ).toBe(4.83)

    expect(
      parsearAppStoreIdDesdeUrl(
        'https://apps.apple.com/ar/app/cocos-invert%C3%AD-ahorr%C3%A1-y-pag%C3%A1/id1634675415',
      ),
    ).toBe('1634675415')
  })
})

describe('obtenerCalificacionesAppStores', () => {
  it('obtiene ratings vivos de Belo desde Play Store e iTunes', async () => {
    const log = logGrupo({ fuente: 'test', tipo: 'extraccion' })
    const ratings = await obtenerCalificacionesAppStores(
      log,
      CALIFICACIONES_APPS_REMESAS.belo,
    )

    expect(ratings.calificacionAndroid).toBeGreaterThan(3)
    expect(ratings.calificacionAndroid).toBeLessThanOrEqual(5)
    expect(ratings.calificacionIos).toBeGreaterThan(3)
    expect(ratings.calificacionIos).toBeLessThanOrEqual(5)
  }, 60000)

  it('obtiene ratings vivos de Cocos desde Play Store e iTunes', async () => {
    const log = logGrupo({ fuente: 'test', tipo: 'extraccion' })
    const ratings = await obtenerCalificacionesAppStores(
      log,
      CALIFICACIONES_APPS_REMESAS.cocos,
    )

    expect(ratings.calificacionAndroid).toBeGreaterThan(3)
    expect(ratings.calificacionAndroid).toBeLessThanOrEqual(5)
    expect(ratings.calificacionIos).toBeGreaterThan(3)
    expect(ratings.calificacionIos).toBeLessThanOrEqual(5)
  }, 60000)
})

describe.skipIf(!tieneFirecrawl)('extraerRemesas', () => {
  it('extrae tabla de remesas desde dolarito.ar/remotito', async () => {
    const payload = await extraerRemesas()
    const remesas = payload.remesas

    expect(payload.fechaActualizacion).toBeTruthy()
    expect(payload.fechaActualizacion).toMatch(/Z$/)
    expect(Array.isArray(remesas)).toBe(true)
    expect(remesas.length).toBeGreaterThan(0)

    const companias = new Set(remesas.map(r => r.compania))
    expect(companias.size).toBe(remesas.length)

    for (const row of remesas) {
      expect(typeof row.compania).toBe('string')
      expect(row.compania.length).toBeGreaterThan(0)
      expect(typeof row.cuentaPropia).toBe('boolean')
      expect(typeof row.inversiones).toBe('boolean')
      expect(typeof row.tarjetaUsa).toBe('boolean')
      if (row.detalles) {
        expect(typeof row.detalles).toBe('object')
      }
    }

    const takenos = remesas.find(
      row => row.compania.toLowerCase() === 'takenos',
    )

    expect(takenos).toBeDefined()

    expect(takenos.costoRecibirPagos).toBe('0')

    if (takenos?.detalles?.costoRecibirPagos) {
      expect(takenos.detalles.costoRecibirPagos).toMatch(/25 USD|Para ACH es 0/)
    }

    const cocos = remesas.find(row => row.compania.toLowerCase() === 'cocos')

    if (cocos) {
      expect(cocos.compania).toBe('Cocos')
      expect(cocos.cuentaPropia).toBe(true)
      expect(cocos.moneda).toBe('FIAT')
    }

    const belo = remesas.find(row => row.compania.toLowerCase() === 'belo')

    if (belo) {
      expect(belo.compania).toBe('Belo')
      expect(belo.cuentaPropia).toBe(true)
      expect(belo.moneda).toBe('CRIPTO')
      expect(belo.tarjetaUsa).toBe(true)
      expect(belo.costoRecibirPagos).toBe('3 USD (ACH) / 20 USD (Wire)')
    }

    const ripio = remesas.find(row => row.compania.toLowerCase() === 'ripio')

    if (ripio) {
      expect(ripio.compania).toBe('Ripio')
      expect(ripio.cuentaPropia).toBe(true)
      expect(ripio.moneda).toBe('CRIPTO')
      expect(ripio.tarjetaUsa).toBe(false)
      expect(ripio.costoRecibirPagos).toMatch(/1\.?5%/)
    }
  }, 180000)
})

describe('mapearRipioDesdeExtracciones', () => {
  it('fusiona card + cuenta exterior priorizando fees y evitando cashback', () => {
    const remesa = mapearRipioDesdeExtracciones([
      {
        fuente: 'tarjeta',
        datos: {
          compania: 'Ripio',
          cuentaPropia: true,
          moneda: 'CRIPTO',
          inversiones: true,
          tarjetaUsa: true,
          costoRecibirPagos: '4% pagando con cripto y 1% pagando con ARS',
          costoMantenimientoTarjeta: '0%',
          costoTarjeta: 'Sin costo de mantenimiento',
          retiroArs: 'No especificado',
          calificacionAndroid: 4.5,
          calificacionIos: 4.3,
          detalles: {
            costoRecibirPagos: '4% por cripto, 1% por ARS',
            tarjetaUsa: 'Full funcionalidad internacional',
            inversiones: 'Rendimientos en tus criptos',
          },
        },
      },
      {
        fuente: 'cuentaExterior',
        datos: {
          compania: 'Ripio',
          cuentaPropia: true,
          moneda: 'CRIPTO',
          inversiones: true,
          tarjetaUsa: false,
          costoRecibirPagos: '1.5%',
          costoMantenimientoTarjeta: '5 USD (personas físicas)',
          detalles: {
            moneda: 'USD a UXD',
            inversiones: '2% anual de recompensa',
            tarjetaUsa: 'No es tarjeta emitida en EEUU',
            costoRecibirPagos: '1.5% más 0.50 USD (ACH) o 20 USD (Wire)',
            costoMantenimientoTarjeta: '5 USD anuales (físicas)',
          },
        },
      },
      {
        fuente: 'ach',
        datos: {
          compania: 'Ripio',
          cuentaPropia: true,
          moneda: 'CRIPTO',
          inversiones: false,
          tarjetaUsa: false,
          costoRecibirPagos: '1.5% + 0.50 USD',
          retiroArs: '0.50 USD',
          detalles: {
            moneda: 'se acredita en forma de criptodólares a través de UXD',
            costoRecibirPagos:
              '1.5% del monto recibido más un costo fijo de 0.50 USD',
          },
        },
      },
    ])

    expect(remesa).toMatchObject({
      compania: 'Ripio',
      cuentaPropia: true,
      moneda: 'CRIPTO',
      inversiones: true,
      tarjetaUsa: false,
      costoRecibirPagos: '1.5%',
      costoMantenimientoTarjeta: '0 USD',
      costoTarjeta: '0%',
      retiroArs: '0',
      calificacionAndroid: 4.5,
      calificacionIos: 4.3,
    })

    expect(remesa.detalles?.costoRecibirPagos).toMatch(/1\.5%/)
    expect(remesa.detalles?.costoRecibirPagos.toLowerCase()).toMatch(/ach|wire/)
    expect(remesa.detalles?.costoRecibirPagos.toLowerCase()).not.toContain(
      'cashback',
    )
  })
})

describe.skipIf(!tieneFirecrawl)('extraerRipioRemesas', () => {
  it('extrae Ripio desde cripto-card + cuenta exterior', async () => {
    const log = logGrupo({ fuente: 'test', tipo: 'extraccion' })
    const remesa = await extraerRipioRemesas(log)

    expect(remesa).toMatchObject({
      compania: 'Ripio',
      cuentaPropia: true,
      moneda: 'CRIPTO',
      inversiones: true,
      tarjetaUsa: false,
      costoMantenimientoTarjeta: '0 USD',
    })

    expect(remesa.costoRecibirPagos).toMatch(/1\.?5%/)
  }, 180000)
})

describe('extraerCocosRemesas', () => {
  it('extrae Cocos desde rendimientos.co/tty.js', async () => {
    const log = logGrupo({ fuente: 'test', tipo: 'extraccion' })
    const remesa = await extraerCocosRemesas(log)

    expect(remesa).toMatchObject({
      compania: 'Cocos',
      cuentaPropia: expect.any(Boolean),
      moneda: 'FIAT',
      inversiones: expect.any(Boolean),
      tarjetaUsa: expect.any(Boolean),
    })

    if (remesa.costoRecibirPagos) {
      expect(typeof remesa.costoRecibirPagos).toBe('string')
    }

    expect(remesa.calificacionAndroid).toBeGreaterThan(3)
    expect(remesa.calificacionIos).toBeGreaterThan(3)
  }, 60000)
})

describe.skipIf(!tieneFirecrawl)('extraerBeloRemesas', () => {
  it('extrae Belo desde belo.app + help center', async () => {
    const log = logGrupo({ fuente: 'test', tipo: 'extraccion' })
    const remesa = await extraerBeloRemesas(log)

    expect(remesa).toMatchObject({
      compania: 'Belo',
      cuentaPropia: true,
      moneda: 'CRIPTO',
      inversiones: true,
      tarjetaUsa: true,
      costoMantenimientoTarjeta: '0 USD',
    })

    expect(remesa.costoRecibirPagos).toBe('3 USD (ACH) / 20 USD (Wire)')
    expect(remesa.detalles.costoRecibirPagos).toContain('20 USD por Wire')
    expect(remesa.calificacionAndroid).toBeGreaterThan(3)
    expect(remesa.calificacionIos).toBeGreaterThan(3)
  }, 180000)
})
