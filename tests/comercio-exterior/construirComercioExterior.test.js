import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { construirComercioExterior } from '@/comercio-exterior/normalizacion/construirComercioExterior.js'
import { isoDePais, paisesSinIso } from '@/comercio-exterior/paisesIso.js'

const nomenclaturas = JSON.parse(
  await readFile(
    new URL('./fixtures/nomenclaturas.json', import.meta.url),
    'utf8',
  ),
)
const exportaciones = JSON.parse(
  await readFile(
    new URL('./fixtures/exportaciones.json', import.meta.url),
    'utf8',
  ),
)
const importaciones = JSON.parse(
  await readFile(
    new URL('./fixtures/importaciones.json', import.meta.url),
    'utf8',
  ),
)

describe('mapeo ISO de países INDEC', () => {
  it('traduce códigos ISO y deja residuales en null', () => {
    expect(isoDePais('BR')).toEqual({ iso2: 'BR', iso3: 'BRA' })
    expect(isoDePais('US')).toEqual({ iso2: 'US', iso3: 'USA' })
    expect(isoDePais('XR')).toEqual({ iso2: null, iso3: null })
    expect(isoDePais('VG')).toEqual({ iso2: null, iso3: null })
    expect(paisesSinIso(['BR', 'XR', 'XP', 'US'])).toEqual(['XP', 'XR'])
  })
})

describe('construcción de comercio exterior', () => {
  const resultado = construirComercioExterior(
    { nomenclaturas, exportaciones, importaciones },
    { actualizado: '2026-12-20' },
  )

  it('arma el catálogo con ISO, rubros y último período', () => {
    expect(resultado.resumen.unidad).toBe('dólares estadounidenses')
    expect(resultado.resumen.ultimo).toEqual({ periodo: '2025-02' })
    expect(resultado.resumen.paises.find(p => p.id === 'BR')).toMatchObject({
      nombre: 'Brasil',
      iso3: 'BRA',
      iso2: 'BR',
    })
    expect(resultado.resumen.paises.find(p => p.id === 'XR')).toMatchObject({
      iso3: null,
      iso2: null,
    })
    expect(resultado.sinIso).toContain('XR')
    expect(resultado.ultimoAnioCompleto).toBe(2024)
  })

  it('agrega anual por país y marca el año en curso como parcial', () => {
    expect(resultado.anual).toEqual([
      {
        anio: 2024,
        paisId: 'BR',
        exportaciones: 175.5,
        importaciones: 30,
        saldo: 145.5,
      },
      {
        anio: 2024,
        paisId: 'US',
        exportaciones: 80,
        importaciones: 12,
        saldo: 68,
      },
      {
        anio: 2024,
        paisId: 'XR',
        exportaciones: 10,
        importaciones: 0,
        saldo: 10,
      },
      {
        anio: 2025,
        paisId: 'BR',
        exportaciones: 55.25,
        importaciones: 12.5,
        saldo: 42.75,
        parcial: true,
        mesHasta: 2,
      },
      {
        anio: 2025,
        paisId: 'US',
        exportaciones: 20,
        importaciones: 6,
        saldo: 14,
        parcial: true,
        mesHasta: 2,
      },
    ])
  })

  it('publica mensual YYYY-MM y omite el valor secreto', () => {
    const eneroUs = resultado.mensual.find(
      fila => fila.periodo === '2025-01' && fila.paisId === 'US',
    )
    expect(eneroUs).toBeUndefined()
    expect(
      resultado.mensual.find(
        fila => fila.periodo === '2025-02' && fila.paisId === 'BR',
      ),
    ).toEqual({
      periodo: '2025-02',
      paisId: 'BR',
      exportaciones: 15.25,
      importaciones: 4.5,
    })
  })

  it('suma rubros y usos de todos los países', () => {
    expect(resultado.rubrosAnual).toContainEqual({
      anio: 2024,
      tipo: 'exportacion',
      rubroId: '1',
      valor: 240.5,
    })
    expect(resultado.rubrosAnual).toContainEqual({
      anio: 2025,
      tipo: 'importacion',
      usoId: '1',
      valor: 14,
      parcial: true,
      mesHasta: 2,
    })
  })

  it('abre el último año completo y el YTD por país', () => {
    expect(resultado.porPais.BR.exportaciones).toEqual([
      { anio: 2024, rubroId: '1', valor: 150.5 },
      { anio: 2024, rubroId: '2', valor: 25 },
      { anio: 2025, rubroId: '1', valor: 40, parcial: true, mesHasta: 2 },
      { anio: 2025, rubroId: '2', valor: 15.25, parcial: true, mesHasta: 2 },
    ])
    expect(resultado.porPais.BR.importaciones).toEqual([
      { anio: 2024, usoId: '1', valor: 30 },
      { anio: 2025, usoId: '1', valor: 8, parcial: true, mesHasta: 2 },
      { anio: 2025, usoId: '5', valor: 4.5, parcial: true, mesHasta: 2 },
    ])
  })
})
