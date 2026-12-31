import { readFileSync } from 'node:fs'
import axios from 'axios'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  limpiarObservacion,
  parsearComisionesBancos,
  parsearImporte,
  parsearTea,
} from '@/finanzas/bancos/comisiones/extraccion/extraerComisionesBancos.js'
import { ejecutarComisionesBancos } from '@/finanzas/bancos/comisiones/comisiones-bancos.comando.js'
import { escribirRuta } from '@/utils/rutas.js'

vi.mock('@/utils/rutas.js', () => ({ escribirRuta: vi.fn() }))

const { categorias, textos } = JSON.parse(
  readFileSync(
    new URL('./fixtures/comisiones-cargos.json', import.meta.url),
    'utf8',
  ),
)

function buscar(datos, codigoEntidad, producto) {
  return datos.comisiones.find(
    c => c.codigoEntidad === codigoEntidad && c.producto === producto,
  )
}

function simularBcra(respuestas) {
  vi.spyOn(axios, 'get').mockImplementation(async url => {
    const categoria = url.match(/category=(\d+)/)?.[1]
    return { data: categoria ? respuestas[categoria] : textos }
  })
}

afterEach(() => {
  vi.restoreAllMocks()
  escribirRuta.mockClear()
})

describe('parsearComisionesBancos', () => {
  const datos = parsearComisionesBancos(categorias, textos)

  it('normaliza metadatos y los 12 productos', () => {
    expect(datos).toMatchObject({
      fechaInformacion: '2026-11-30',
      periodo: '2026-12',
      enlace: 'https://www.bcra.gob.ar/comisiones-cargos/',
    })
    expect(datos.productos).toHaveLength(12)
    expect(new Set(datos.comisiones.map(c => c.producto)).size).toBe(12)
  })

  it('parsea la caja de ahorro completa', () => {
    expect(buscar(datos, '17', 'caja-ahorro')).toEqual({
      codigoEntidad: '17',
      entidad: 'BANCO BBVA ARGENTINA S.A.',
      nombreComercial: 'BBVA',
      logo: 'https://api.argentinadatos.com/static/logos/bbva.png',
      producto: 'caja-ahorro',
      conceptos: {
        mantenimientoMensual: 0,
        tarjetaDebitoApertura: 0,
        tarjetaDebitoAdicional: 0,
        reposicionTarjetaDebito: 12995,
        cajeroSucursalPropia: 0,
        cajeroFueraSucursal: 0,
        cajeroOtraEntidadMismaRed: 6700,
        cajeroOtraEntidadOtraRed: 6700,
        cajeroExterior: 10925,
        cajeroExteriorUsd: null,
      },
      tea: 0.0005,
      observaciones: null,
    })
  })

  it('parsea tarjetas y paquetes', () => {
    expect(buscar(datos, '17', 'tarjeta-black')).toMatchObject({
      conceptos: {
        emision: 0,
        renovacionAnual: 0,
        mantenimientoMensual: 62000,
        reposicion: 16000,
        tarjetaAdicional: 0,
      },
      tea: 1.0116,
      observaciones:
        'SI SE ENCUENTRA DENTRO DEL PAQUETE BLACK ESTA BONIFICADA.',
    })
    expect(buscar(datos, '29', 'paquete-previsional').conceptos).toEqual({
      mantenimientoMensual: 14094,
    })
    expect(buscar(datos, '17', 'paquete-black').tea).toBeNull()
  })

  it('suma la observación publicada aparte para Galicia', () => {
    expect(buscar(datos, '7', 'caja-ahorro').observaciones).toContain('0,50%')
  })

  it('falla si una categoría falta o está vacía', () => {
    const { 9: _, ...sinCategoria } = categorias
    expect(() => parsearComisionesBancos(sinCategoria)).toThrow('paquete-black')
    expect(() =>
      parsearComisionesBancos({
        ...categorias,
        1: { data: { ...categorias[1].data, entidades: [] } },
      }),
    ).toThrow('caja-ahorro')
  })
})

describe('limpiarObservacion', () => {
  it('convierte marcadores de vacío en null', () => {
    for (const texto of [
      'NAN. ',
      'nan',
      'N/A',
      'N/A.',
      'NA',
      '-',
      '-.',
      '.',
      '',
      null,
    ]) {
      expect(limpiarObservacion(texto), String(texto)).toBeNull()
    }
  })

  it('conserva observaciones reales', () => {
    expect(limpiarObservacion('NACION  PLUS. ')).toBe('NACION PLUS.')
  })
})

describe('importes', () => {
  it('distingue pesos, dólares y no aplica', () => {
    expect(parsearImporte('$ 1.350.844,50')).toEqual({
      moneda: 'ARS',
      monto: 1350844.5,
    })
    expect(parsearImporte('U$S 6,05')).toEqual({ moneda: 'USD', monto: 6.05 })
    expect(parsearImporte('N/A')).toBeNull()
    expect(() => parsearImporte('consultar')).toThrow('no reconocido')
  })

  it('convierte la TEA a decimal', () => {
    expect(parsearTea('243,59%')).toBe(2.4359)
    expect(parsearTea(undefined)).toBeNull()
  })
})

describe('ejecutarComisionesBancos', () => {
  it('guarda cuando todas las categorías responden', async () => {
    simularBcra(categorias)
    await ejecutarComisionesBancos()
    expect(escribirRuta).toHaveBeenCalledWith(
      '/finanzas/bancos/comisiones',
      expect.objectContaining({ periodo: '2026-12' }),
    )
  })

  it('conserva los datos existentes si falla una categoría', async () => {
    simularBcra({ ...categorias, 5: { success: false } })
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await ejecutarComisionesBancos()
    expect(escribirRuta).not.toHaveBeenCalled()
  })
})
