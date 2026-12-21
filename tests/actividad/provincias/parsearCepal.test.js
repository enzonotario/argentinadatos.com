import { describe, expect, it } from 'vitest'
import { construirVab } from '@/actividad/provincias/normalizacion/construirVab.js'
import { parsearLibroCepal } from '@/actividad/provincias/parseo/parsearCepal.js'
import { libroCepalFixture, totalesFixture } from './fixtures/libro.js'

function sumaJurisdicciones(filas, anio) {
  return filas
    .filter(
      fila =>
        fila.anio === anio &&
        (fila.tipo === 'provincia' || fila.tipo === 'no-distribuido'),
    )
    .reduce((acc, fila) => acc + (fila.valor || 0), 0)
}

describe('parseo CEPAL VAB', () => {
  it('lee la portada, los códigos INDEC y el estado de cada año', () => {
    const parseado = parsearLibroCepal(libroCepalFixture())
    expect(parseado.actualizacion).toBe('Actualización preliminar 2025')

    const caba2004 = parseado.registros.find(
      fila =>
        fila.provinciaId === '02' && fila.anio === 2004 && fila.ramaId === 'A1',
    )
    expect(caba2004).toMatchObject({
      tipo: 'provincia',
      provincia: 'Ciudad Autónoma de Buenos Aires',
      estado: null,
      valor: 10,
    })

    const noDistribuido = parseado.registros.find(
      fila => fila.jurId === 99 && fila.anio === 2025,
    )
    expect(noDistribuido).toMatchObject({
      tipo: 'no-distribuido',
      provinciaId: null,
      provincia: 'No distribuido',
      estado: 'preliminar',
    })
  })

  it('arma VAB, sectores y ramas y cierra el total nacional', () => {
    const construido = construirVab(parsearLibroCepal(libroCepalFixture()), {
      actualizado: '2026-12-21',
    })
    const esperados = totalesFixture()

    expect(construido.resumen).toMatchObject({
      unidad: 'millones de pesos a precios básicos constantes de 2004',
      actualizacion: 'Actualización preliminar 2025',
      ultimoAnio: 2025,
    })
    expect(construido.resumen.provincias.map(item => item.id)).toContain('02')
    expect(construido.resumen.sectores.map(item => item.id)).toEqual(['A', 'D'])

    for (const anio of [2004, 2024, 2025]) {
      const total = construido.vab.find(
        fila => fila.anio === anio && fila.tipo === 'total',
      )
      expect(total.valor).toBe(esperados[anio].total)
      expect(
        Math.abs(sumaJurisdicciones(construido.vab, anio) - total.valor),
      ).toBeLessThan(1e-6)
    }

    const ba2025 = construido.vab.find(
      fila => fila.anio === 2025 && fila.provinciaId === '06',
    )
    expect(ba2025).toMatchObject({
      tipo: 'provincia',
      provincia: 'Buenos Aires',
      valor: 84,
      estado: 'preliminar',
    })
    expect(ba2025.participacion).toBeCloseTo((84 / 122) * 100, 4)
    expect(ba2025.variacion).toBeCloseTo((84 / 77 - 1) * 100, 4)

    const total2004 = construido.vab.find(
      fila => fila.anio === 2004 && fila.tipo === 'total',
    )
    expect(total2004.variacion).toBeNull()
    expect(total2004.estado).toBeNull()

    const sectorNacionalA = construido.sectores.find(
      fila =>
        fila.anio === 2004 &&
        fila.provinciaId == null &&
        fila.provincia === 'Total nacional' &&
        fila.sectorId === 'A',
    )
    expect(sectorNacionalA.valor).toBe(41)

    expect(construido.ramasPorProvincia['02'].ramas).toContainEqual({
      anio: 2024,
      ramaId: 'D1',
      rama: 'Elaboración de productos alimenticios y bebidas',
      sectorId: 'D',
      valor: 22,
      estado: 'provisorio',
    })
  })
})
