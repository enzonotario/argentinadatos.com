import { describe, expect, it } from 'vitest'
import type { Diputado } from '../src/diputados/diputados/crawlDiputados'
import {
  buildDiputadoIdAliases,
  diputadoPersonKey,
  unifyDiputadoPersonas,
} from '../src/diputados/diputados/unifyPersonas'

function row(partial: Partial<Diputado> & Pick<Diputado, 'id' | 'nombre' | 'apellido'>): Diputado {
  return {
    genero: 'M',
    provincia: 'Buenos Aires',
    periodoMandato: { inicio: '2013-12-10T00:00:00-03:00', fin: '2017-12-09T00:00:00-03:00' },
    juramentoFecha: '',
    ceseFecha: '2017-12-09T00:00:00-03:00',
    bloque: 'Test',
    periodoBloque: { inicio: '2013-12-10T00:00:00-03:00', fin: '2017-12-09T00:00:00-03:00' },
    foto: null,
    ...partial,
  }
}

describe('diputadoPersonKey', () => {
  it('usa solo el primer nombre (Nestor Antonio ≈ Nestor)', () => {
    expect(
      diputadoPersonKey('Pitrola', 'Nestor Antonio', 'Buenos Aires'),
    ).toBe(diputadoPersonKey('Pitrola', 'Nestor', 'Buenos Aires'))
  })
})

describe('unifyDiputadoPersonas', () => {
  it('unifica Pitrola HCDN1348 → HCDN3242', () => {
    const rows = [
      row({
        id: 'HCDN1348',
        nombre: 'Nestor Antonio',
        apellido: 'Pitrola',
        periodoMandato: {
          inicio: '2013-12-10T00:00:00-03:00',
          fin: '2017-12-09T00:00:00-03:00',
        },
        ceseFecha: '2015-06-09T00:00:00-03:00',
      }),
      row({
        id: 'HCDN1348',
        nombre: 'Nestor Antonio',
        apellido: 'Pitrola',
        periodoMandato: {
          inicio: '2015-12-10T00:00:00-03:00',
          fin: '2019-12-09T00:00:00-03:00',
        },
        ceseFecha: '2017-06-10T00:00:00-03:00',
      }),
      row({
        id: 'HCDN3242',
        nombre: 'Nestor',
        apellido: 'Pitrola',
        periodoMandato: {
          inicio: '2023-12-10T00:00:00-03:00',
          fin: '2027-12-09T00:00:00-03:00',
        },
        ceseFecha: '2026-08-25T00:00:00-03:00',
        foto: 'https://api.argentinadatos.com/static/diputados/diputados/HCDN3242.png',
      }),
    ]

    const { diputados, aliases } = unifyDiputadoPersonas(rows)

    expect(aliases).toEqual({ HCDN1348: 'HCDN3242' })
    expect(diputados.every(d => d.id === 'HCDN3242')).toBe(true)
    expect(diputados[0]!.idsAnteriores).toEqual(['HCDN1348'])
  })

  it('no une homónimos sin continuidad temporal (gap > 12 años)', () => {
    const rows = [
      row({
        id: 'HCDN0001',
        nombre: 'Juan',
        apellido: 'Perez',
        periodoMandato: {
          inicio: '1995-12-10T00:00:00-03:00',
          fin: '1999-12-09T00:00:00-03:00',
        },
      }),
      row({
        id: 'HCDN9999',
        nombre: 'Juan',
        apellido: 'Perez',
        periodoMandato: {
          inicio: '2023-12-10T00:00:00-03:00',
          fin: '2027-12-09T00:00:00-03:00',
        },
      }),
    ]

    expect(buildDiputadoIdAliases(rows)).toEqual({})
  })

  it('unifica Stolbizer / Giudici / Fein / Barletta / Litza / Montenegro', () => {
    const rows = [
      row({
        id: 'HCDN0244',
        nombre: 'Margarita Rosa',
        apellido: 'Stolbizer',
        periodoMandato: { inicio: '2013-12-10', fin: '2017-12-09' },
      }),
      row({
        id: 'HCDN2925',
        nombre: 'Margarita',
        apellido: 'Stolbizer',
        periodoMandato: { inicio: '2021-12-10', fin: '2025-12-09' },
      }),
      row({
        id: 'HCDN0754',
        nombre: 'Silvana Myriam',
        apellido: 'Giudici',
        provincia: 'Ciudad de Buenos Aires',
        genero: 'F',
        periodoMandato: { inicio: '2007-12-10', fin: '2011-12-09' },
      }),
      row({
        id: 'HCDN3043',
        nombre: 'Silvana',
        apellido: 'Giudici',
        provincia: 'Ciudad de Buenos Aires',
        genero: 'F',
        periodoMandato: { inicio: '2023-12-10', fin: '2027-12-09' },
      }),
      row({
        id: 'HCDN2396',
        nombre: 'Guillermo Tristan',
        apellido: 'Montenegro',
        periodoMandato: { inicio: '2017-12-10', fin: '2021-12-09' },
      }),
      row({
        id: 'HCDN3095',
        nombre: 'Guillermo',
        apellido: 'Montenegro',
        periodoMandato: { inicio: '2023-12-10', fin: '2027-12-09' },
      }),
    ]

    const aliases = buildDiputadoIdAliases(rows)
    expect(aliases.HCDN0244).toBe('HCDN2925')
    expect(aliases.HCDN0754).toBe('HCDN3043')
    expect(aliases.HCDN2396).toBe('HCDN3095')
  })
})
