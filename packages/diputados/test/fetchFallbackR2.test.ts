import { describe, expect, it } from 'vitest'
import type { Diputado } from '../src/diputados/diputados/crawlDiputados'
import {
  mapR2LegisladoresToDiputados,
  normalizeProvinciaR2,
} from '../src/diputados/diputados/fetchFallbackR2'

describe('fetchFallbackR2', () => {
  it('normaliza CABA y Tierra del Fuego', () => {
    expect(normalizeProvinciaR2('CABA')).toBe('Ciudad de Buenos Aires')
    expect(normalizeProvinciaR2('Ciudad Autónoma de Buenos Aires')).toBe('Ciudad de Buenos Aires')
    expect(normalizeProvinciaR2('Tierra del Fuego, Antártida e Islas del Atlántico Sur')).toBe('Tierra del Fuego')
    expect(normalizeProvinciaR2('Buenos Aires')).toBe('Buenos Aires')
  })

  it('matchea existentes (exacto y por primer nombre/apodo), preserva metadatos, actualiza bloque y sintetiza nuevos', () => {
    const existing: Diputado[] = [
      {
        id: 'HCDN0788',
        nombre: 'Cristian A.',
        apellido: 'Ritondo',
        genero: 'M',
        provincia: 'Buenos Aires',
        periodoMandato: {
          inicio: '2023-12-10T00:00:00-03:00',
          fin: '2027-12-09T00:00:00-03:00',
        },
        juramentoFecha: '2023-12-07T00:00:00-03:00',
        ceseFecha: '2027-12-09T00:00:00-03:00',
        bloque: 'Pro',
        periodoBloque: {
          inicio: '2023-12-10T00:00:00-03:00',
          fin: '2027-12-09T00:00:00-03:00',
        },
        foto: 'https://api.argentinadatos.com/static/diputados/diputados/HCDN0788.jpg',
        banca: 45,
      },
      {
        id: 'HCDN3140',
        nombre: 'Ernesto Pipi',
        apellido: 'Ali',
        genero: 'M',
        provincia: 'San Luis',
        periodoMandato: {
          inicio: '2023-12-10T00:00:00-03:00',
          fin: '2027-12-09T00:00:00-03:00',
        },
        juramentoFecha: '',
        ceseFecha: '2027-12-09T00:00:00-03:00',
        bloque: 'Unión por la Patria',
        periodoBloque: {
          inicio: '2023-12-10T00:00:00-03:00',
          fin: '2027-12-09T00:00:00-03:00',
        },
        foto: 'https://api.argentinadatos.com/static/diputados/diputados/HCDN3140.jpg',
        banca: 102,
      },
    ]

    const now = new Date('2026-11-29T12:00:00Z')
    const mapped = mapR2LegisladoresToDiputados(
      [
        {
          apellido: 'RITONDO',
          nombre: 'Cristian',
          provincia: 'Buenos Aires',
          bloque: 'PRO',
          iniciaMandato: '10/12/2023',
          finalizaMandato: '09/12/2027',
          foto: 'https://example.com/ritondo.png',
        },
        {
          apellido: 'ALI',
          nombre: 'Ernesto',
          provincia: 'San Luis',
          bloque: 'PRIMERO SAN LUIS',
          iniciaMandato: '31/01/2024',
          finalizaMandato: '09/12/2027',
          foto: 'https://example.com/ali.png',
        },
        {
          apellido: 'MATZKIN',
          nombre: 'Martin',
          provincia: 'La Pampa',
          bloque: 'LA LIBERTAD AVANZA',
          iniciaMandato: '24/06/2026',
          finalizaMandato: '09/12/2029',
          foto: 'https://example.com/matzkin.png',
        },
      ],
      existing,
      now,
    )

    expect(mapped).toHaveLength(3)

    // Ritondo: mismo bloque, preserva id/foto/banca/periodoBloque
    expect(mapped[0]).toMatchObject({
      id: 'HCDN0788',
      bloque: 'Pro',
      banca: 45,
      foto: 'https://api.argentinadatos.com/static/diputados/diputados/HCDN0788.jpg',
    })
    expect(mapped[0]!.periodoBloque.inicio).toBe('2023-12-10T00:00:00-03:00')

    // Ali: cambió de bloque y actualiza fecha real de inicio de mandato
    expect(mapped[1]).toMatchObject({
      id: 'HCDN3140',
      bloque: 'Primero San Luis',
      banca: 102,
      foto: 'https://api.argentinadatos.com/static/diputados/diputados/HCDN3140.jpg',
    })
    expect(mapped[1]!.periodoMandato.inicio?.startsWith('2024-01-31')).toBe(true)
    expect(mapped[1]!.periodoBloque.inicio).not.toBe('2023-12-10T00:00:00-03:00')

    // Matzkin: diputado nuevo sintetizado con foto de R2 y fechas exactas
    expect(mapped[2]).toMatchObject({
      nombre: 'Martin',
      apellido: 'Matzkin',
      provincia: 'La Pampa',
      bloque: 'La Libertad Avanza',
      foto: 'https://example.com/matzkin.png',
    })
    expect(mapped[2]!.id).toMatch(/^HCDN-GEN-/)
    expect(mapped[2]!.periodoMandato.inicio?.startsWith('2026-06-24')).toBe(true)
    expect(mapped[2]!.periodoMandato.fin?.startsWith('2029-12-09')).toBe(true)
  })

  it('prioriza al diputado activo ante homónimos históricos (Montenegro LLA vs PRO 2017)', () => {
    const existing: Diputado[] = [
      {
        id: 'HCDN2396',
        nombre: 'Guillermo Tristan',
        apellido: 'Montenegro',
        genero: 'M',
        provincia: 'Buenos Aires',
        periodoMandato: {
          inicio: '2017-12-10T00:00:00-03:00',
          fin: '2021-12-09T00:00:00-03:00',
        },
        juramentoFecha: '',
        ceseFecha: '2019-12-04T00:00:00-03:00',
        bloque: 'Pro',
        periodoBloque: {
          inicio: '2017-12-10T00:00:00-03:00',
          fin: '2019-12-04T00:00:00-03:00',
        },
        foto: null,
      },
      {
        id: 'HCDN3095',
        nombre: 'Guillermo',
        apellido: 'Montenegro',
        genero: 'M',
        provincia: 'Buenos Aires',
        periodoMandato: {
          inicio: '2023-12-10T00:00:00-03:00',
          fin: '2027-12-09T00:00:00-03:00',
        },
        juramentoFecha: '',
        ceseFecha: '2027-12-09T00:00:00-03:00',
        bloque: 'La Libertad Avanza',
        periodoBloque: {
          inicio: '2023-12-10T00:00:00-03:00',
          fin: '2027-12-09T00:00:00-03:00',
        },
        foto: null,
      },
    ]

    const mapped = mapR2LegisladoresToDiputados(
      [
        {
          apellido: 'MONTENEGRO',
          nombre: 'Guillermo Tristan',
          provincia: 'Buenos Aires',
          bloque: 'LA LIBERTAD AVANZA',
          iniciaMandato: '10/12/2023',
          finalizaMandato: '09/12/2027',
        },
      ],
      existing,
      new Date('2026-11-29T12:00:00Z'),
    )

    expect(mapped).toHaveLength(1)
    expect(mapped[0]!.id).toBe('HCDN3095')
  })

  it('cierra ceseFecha de activos ausentes cuando el roster R2 es completo (≥240)', () => {
    const now = new Date('2026-12-05T15:00:00Z')
    const existing: Diputado[] = [
      {
        id: 'HCDN3234',
        nombre: 'Adrian',
        apellido: 'Ravier',
        genero: 'M',
        provincia: 'La Pampa',
        periodoMandato: {
          inicio: '2025-12-10T00:00:00-03:00',
          fin: '2029-12-09T00:00:00-03:00',
        },
        juramentoFecha: '',
        ceseFecha: '2029-12-09T00:00:00-03:00',
        bloque: 'La Libertad Avanza',
        periodoBloque: {
          inicio: '2025-12-10T00:00:00-03:00',
          fin: '2029-12-09T00:00:00-03:00',
        },
        foto: null,
      },
    ]

    const rows = Array.from({ length: 240 }, (_, i) => ({
      apellido: `Diputado${i}`,
      nombre: `Nombre${i}`,
      provincia: 'Buenos Aires',
      bloque: 'PRO',
      iniciaMandato: '10/12/2023',
      finalizaMandato: '09/12/2027',
    }))

    const mapped = mapR2LegisladoresToDiputados(rows, existing, now)
    const closed = mapped.find(d => d.id === 'HCDN3234')
    expect(closed).toBeTruthy()
    expect(new Date(closed!.ceseFecha).getTime()).toBeLessThan(now.getTime())
  })
})
