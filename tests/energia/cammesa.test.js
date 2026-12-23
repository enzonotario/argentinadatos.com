import { describe, expect, it } from 'vitest'
import {
  agregarDemandaDia,
  agregarGeneracionDia,
  completarPuntoGeneracion,
  deduplicarRegiones,
  energiaGwh,
  fusionarPuntosGeneracion,
  redondear,
} from '@/energia/cammesa/normalizacion/construirEnergia.js'

const sadi = { id: 1002, nombre: 'Total del SADI' }

function puntoDemanda(hora, dem, temp) {
  const punto = {
    fecha: `2026-12-22T${hora}:00.000-0300`,
    dem,
  }
  if (temp !== undefined) punto.temp = temp
  return punto
}

describe('agregación de demanda', () => {
  it('calcula GWh, máximo, hora y temperaturas', () => {
    const puntos = [
      puntoDemanda('00:00', 100, 10),
      puntoDemanda('00:05', 200, 20),
      puntoDemanda('00:10', 150),
      {
        fecha: '2026-12-23T00:00:00.000-0300',
        dem: 999,
        temp: 99,
      },
    ]

    const fila = agregarDemandaDia(puntos, {
      fecha: '2026-12-22',
      region: sadi,
    })

    expect(fila.muestras).toBe(3)
    expect(fila.demandaMaxima).toBe(200)
    expect(fila.horaDemandaMaxima).toBe('00:05')
    expect(fila.demandaMedia).toBe(150)
    expect(fila.energia).toBe(redondear(energiaGwh(450), 3))
    expect(fila.energia).toBe(0.038)
    expect(fila.temperaturaMedia).toBe(15)
    expect(fila.temperaturaMaxima).toBe(20)
    expect(fila.temperaturaMinima).toBe(10)
  })

  it('deja temperaturas en null si CAMMESA no las publicó', () => {
    const fila = agregarDemandaDia(
      [puntoDemanda('12:00', 18000), puntoDemanda('12:05', 18100)],
      { fecha: '2026-12-22', region: sadi },
    )
    expect(fila.temperaturaMedia).toBeNull()
    expect(fila.temperaturaMaxima).toBeNull()
    expect(fila.temperaturaMinima).toBeNull()
  })
})

describe('generación intradía', () => {
  const completo = fecha => ({
    fecha,
    sumTotal: 100,
    hidraulico: 20,
    termico: 40,
    nuclear: 10,
    renovable: 20,
    importacion: 10,
  })

  it('fusiona por timestamp y prefiere la muestra con más fuentes', () => {
    const previa = [
      {
        fecha: '2026-12-23T00:10:00.000-0300',
        sumTotal: 6156,
        nuclear: 1383.2,
        renovable: 3643.5,
        importacion: 1129.3,
      },
      completo('2026-12-23T00:15:00.000-0300'),
    ]
    const nueva = [
      completo('2026-12-23T00:10:00.000-0300'),
      completo('2026-12-23T00:20:00.000-0300'),
      {
        fecha: '2026-12-23T00:20:41.000-0300',
        sumTotal: 50,
        hidraulico: 50,
      },
    ]

    const fusion = fusionarPuntosGeneracion(previa, nueva)
    expect(fusion.map(p => p.fecha)).toEqual([
      '2026-12-23T00:10:00.000-0300',
      '2026-12-23T00:15:00.000-0300',
      '2026-12-23T00:20:00.000-0300',
      '2026-12-23T00:20:41.000-0300',
    ])
    expect(fusion[0].hidraulico).toBe(20)
    expect(fusion[0].termico).toBe(40)
  })

  it('descarta muestras incompletas y puntos fuera de la grilla de 5 minutos', () => {
    expect(
      completarPuntoGeneracion({
        fecha: '2026-12-23T00:10:00.000-0300',
        sumTotal: 6156,
        nuclear: 1383.2,
        renovable: 3643.5,
        importacion: 1129.3,
      }),
    ).toBeNull()

    expect(
      completarPuntoGeneracion({
        fecha: '2026-12-23T00:00:41.000-0300',
        sumTotal: 5082.2,
        hidraulico: 5082.2,
      }),
    ).toBeNull()

    const reconstruido = completarPuntoGeneracion({
      fecha: '2026-12-23T00:00:00.000-0300',
      sumTotal: 201422.1,
      hidraulico: 5303.7,
      termico: 9220.7,
      nuclear: 1384.5,
      renovable: 3243.9,
      importacion: 1145.7,
    })
    expect(reconstruido.total).toBeCloseTo(20298.5, 5)
  })

  it('marca completo cuando hay al menos 280 muestras válidas', () => {
    const puntos = []
    for (let i = 0; i < 280; i++) {
      const minutos = i * 5
      const hh = String(Math.floor(minutos / 60)).padStart(2, '0')
      const mm = String(minutos % 60).padStart(2, '0')
      puntos.push(completo(`2026-12-23T${hh}:${mm}:00.000-0300`))
    }

    const incompleto = agregarGeneracionDia(puntos.slice(0, 279), {
      fecha: '2026-12-23',
      region: sadi,
    })
    const completoDia = agregarGeneracionDia(puntos, {
      fecha: '2026-12-23',
      region: sadi,
    })

    expect(incompleto.completo).toBe(false)
    expect(incompleto.muestras).toBe(279)
    expect(completoDia.completo).toBe(true)
    expect(completoDia.muestras).toBe(280)
    expect(completoDia.total).toBe(redondear(energiaGwh(100 * 280), 3))
    expect(completoDia.hidraulica).toBe(redondear(energiaGwh(20 * 280), 3))
    expect(completoDia.participacion.hidraulica).toBe(20)
    expect(completoDia.potenciaMaxima).toBe(100)
  })
})

describe('catálogo de regiones', () => {
  it('deduplica el id 425 y recorta nombres', () => {
    const regiones = deduplicarRegiones([
      {
        id: 425,
        nombre: 'Buenos Aires',
        idPadre: 535050,
        idElemento: 540020,
      },
      {
        id: 425,
        nombre: 'Provincia de Buenos Aires',
        idPadre: 535052,
        idElemento: 535050,
      },
      {
        id: 1002,
        nombre: 'Total del SADI ',
        idPadre: null,
        idElemento: 535052,
      },
      { id: 1077, nombre: 'Edenor', idPadre: 535044, idElemento: 540019 },
    ])

    expect(regiones).toHaveLength(3)
    const buenosAires = regiones.find(region => region.id === 425)
    expect(buenosAires.nombre).toBe('Provincia de Buenos Aires')
    expect(buenosAires.slug).toBe('provincia-de-buenos-aires')
    expect(buenosAires.tipo).toBe('region')

    const total = regiones.find(region => region.id === 1002)
    expect(total.nombre).toBe('Total del SADI')
    expect(total.slug).toBe('sadi')
    expect(total.tipo).toBe('total')
  })
})
