import { describe, expect, it } from 'vitest'
import { construirOpex } from '@/comercio-exterior/provincias/normalizacion/construirOpex.js'
import {
  parsearLibroAnexoOpex,
  parsearLibroProductosOpex,
  parsearLibroRubrosOpex,
  parsearLibroTotalesOpex,
} from '@/comercio-exterior/provincias/parseo/parsearOpex.js'
import {
  libroAnexoOpexFixture,
  libroProductosOpexFixture,
  libroRubrosOpexFixture,
  libroTotalesOpexFixture,
} from './fixtures/libros.js'

function sumaTipo(filas, anio, tipos) {
  return filas
    .filter(fila => fila.anio === anio && tipos.includes(fila.tipo))
    .reduce((acc, fila) => acc + (fila.total || 0), 0)
}

describe('parseo OPEX', () => {
  it('lee años descendentes, asteriscos, secreto y ceros', () => {
    const totales = parsearLibroTotalesOpex(libroTotalesOpexFixture())
    const hoja = totales.find(item => item.hoja === '2024-2025')
    expect(hoja.anios).toEqual([
      { anio: 2025, provisorio: true },
      { anio: 2024, provisorio: true },
    ])
    const buenosAires = hoja.filas.find(fila => fila.provinciaId === '06')
    expect(buenosAires.valores[2025]).toBe(55)
    expect(buenosAires.region).toBe('Pampeana')

    const rubros = parsearLibroRubrosOpex(
      libroRubrosOpexFixture({ secreto: true }),
    )
    const ba2017 = rubros
      .find(item => item.hoja === '2017-2020')
      .filas.find(fila => fila.provinciaId === '06')
    expect(ba2017.valores[2017].combustibles).toBeNull()
    const caba2024 = rubros
      .find(item => item.hoja === '2024-2025')
      .filas.find(fila => fila.provinciaId === '02')
    expect(caba2024.valores[2024].combustibles).toBe(0)

    const productos = parsearLibroProductosOpex(libroProductosOpexFixture())
    const serie = productos[0].series.find(item => item.provinciaId === '06')
    expect(serie.productos.map(item => item.producto)).toEqual([
      'Cereales',
      'Carnes y sus preparados',
      'Resto de productos',
    ])
    expect(serie.productos[1].valores[2024]).toBeNull()
    expect(serie.productos[2].valores[2024]).toBe(0)
  })

  it('arma series anuales, semestrales y destinos en dólares', () => {
    const construido = construirOpex(
      {
        totales: parsearLibroTotalesOpex(libroTotalesOpexFixture()),
        rubros: parsearLibroRubrosOpex(libroRubrosOpexFixture()),
        productos: parsearLibroProductosOpex(libroProductosOpexFixture()),
        anexo: parsearLibroAnexoOpex(libroAnexoOpexFixture()),
      },
      { actualizado: '2026-12-20' },
    )

    expect(construido.resumen.unidad).toBe('dólares estadounidenses')
    const ba2025 = construido.anual.find(
      fila => fila.anio === 2025 && fila.provinciaId === '06',
    )
    expect(ba2025).toMatchObject({
      provincia: 'Buenos Aires',
      region: 'Pampeana',
      total: 55_000_000,
      primarios: 11_000_000,
      moa: 21_000_000,
      moi: 19_000_000,
      combustibles: 4_000_000,
      provisorio: true,
      tipo: 'provincia',
    })

    const total2025 = construido.anual.find(
      fila => fila.anio === 2025 && fila.tipo === 'total',
    )
    const suma2025 = sumaTipo(construido.anual, 2025, [
      'provincia',
      'extranjero',
      'indeterminado',
    ])
    expect(total2025.total).toBe(102_000_000)
    expect(Math.abs(suma2025 - total2025.total)).toBeLessThan(1)

    expect(
      construido.semestral.find(
        fila => fila.periodo === '2026-S1' && fila.tipo === 'total',
      ),
    ).toMatchObject({
      total: 70_000_000,
      provisorio: true,
    })

    expect(
      construido.destinos.find(
        fila =>
          fila.periodo === '2026-S1' &&
          fila.provinciaId === '02' &&
          fila.destinoId === 'china',
      ).valor,
    ).toBeNull()

    expect(construido.productosPorProvincia['06'].productos).toContainEqual({
      anio: 2025,
      productoId: 'cereales',
      producto: 'Cereales',
      valor: 12_000_000,
      provisorio: true,
    })
  })
})
