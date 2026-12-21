import { describe, expect, it } from 'vitest'
import { construirTurismo } from '@/turismo/normalizacion/construirTurismo.js'
import {
  filasMensualesEoh,
  parsearZipEoh,
} from '@/turismo/parseo/parsearEoh.js'
import { extraerZip } from '@/turismo/parseo/zip.js'
import { zipEohFixture } from './fixtures/libros.js'

describe('parseo EOH', () => {
  it('lee zip, meses, secreto y ocupación', () => {
    const zip = zipEohFixture()
    expect(extraerZip(zip).map(item => item.nombre)).toEqual([
      'eoh_dic25_demanda_cuadros.xls',
      'eoh_dic25_oyd_cuadros.xls',
    ])
    const filas = filasMensualesEoh(parsearZipEoh(zip))
    const totalEnero = filas.find(
      fila => fila.tipo === 'total' && fila.fecha === '2025-01',
    )
    expect(totalEnero.viajeros).toBe(300)
    expect(totalEnero.viajerosResidentes).toBe(250)
    expect(totalEnero.ocupacionHabitaciones).toBe(40.13)
    const mardel = filas.find(
      fila => fila.id === 'mar-del-plata' && fila.fecha === '2025-02',
    )
    expect(mardel.viajeros).toBeNull()
    expect(mardel.ocupacionHabitaciones).toBeNull()
    expect(mardel.provinciaId).toBe('06')
  })

  it('arma regiones con total y destinos', () => {
    const eoh = filasMensualesEoh(parsearZipEoh(zipEohFixture()))
    const construido = construirTurismo(
      {
        eoh,
        internacional: [
          [
            {
              fecha: '2026-10',
              tipo: 'receptivo',
              pasoId: 'total-vias',
              paso: 'Total de vías',
              turistas: 443378,
            },
          ],
        ],
      },
      { actualizado: '2026-12-21' },
    )
    const enero = construido.regiones.filter(fila => fila.fecha === '2025-01')
    const total = enero.find(fila => fila.regionId === 'total')
    const suma = enero
      .filter(fila => fila.regionId !== 'total')
      .reduce((acc, fila) => acc + fila.viajeros, 0)
    expect(total.viajeros).toBe(suma)
    expect(construido.destinos.some(fila => fila.destinoId === 'caba')).toBe(
      true,
    )
    expect(
      construido.destinos.some(fila => fila.destinoId === 'mar-del-plata'),
    ).toBe(true)
    expect(construido.meta.ultimoMes.hoteleriaRegiones).toBe('2025-02')
  })
})
