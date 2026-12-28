import { describe, expect, it } from 'vitest'
import {
  construirRegistroCnvFal,
  vincularAlternativasCnvFal,
} from '@/finanzas/fal/cnv/extraerRegistroCnvFal.js'
import { crearAlternativaFal } from '@/finanzas/fal/extraccion/crearAlternativaFal.js'

const BBVA = 'BBVA ASSET MANAGEMENT ARGENTINA S.A.U. '
const WISE = 'WISE CAPITAL ASSET MANAGEMENT SA '
const TMF = 'TMF Trust Company (Argentina) S.A. (ex-Equity)'

function instrumento(extra) {
  return {
    tipoFAL: 'FCI',
    fechaAutorizacion: '2026-09-30T17:27:21.1877397',
    contratoPresentationId: null,
    contratoUrl: null,
    ...extra,
  }
}

const registro = construirRegistroCnvFal({
  fechaActualizacion: '2026-12-28T00:00:00.000Z',
  instrumentos: [
    instrumento({
      serieID: 88949,
      numeroFF: 7,
      denominacion:
        'FBA Fondo Común de Inversión Abierto de Asistencia Laboral II FCIA FAL',
      entidadHabilitadaId: 31349,
      entidadHabilitada: BBVA,
    }),
    instrumento({
      serieID: 88948,
      numeroFF: 6,
      denominacion:
        'FBA Fondo Común de Inversión Abierto de Asistencia Laboral I FCIA FAL',
      entidadHabilitadaId: 31349,
      entidadHabilitada: BBVA,
    }),
    instrumento({
      serieID: 89050,
      numeroFF: 75,
      denominacion: 'Wise Capital FAL\t',
      entidadHabilitadaId: 104772,
      entidadHabilitada: WISE,
    }),
    instrumento({
      serieID: 89108,
      numeroFF: 114,
      tipoFAL: 'FF',
      denominacion: 'Fideicomiso Financiero Criteria FAL ',
      entidadHabilitadaId: 85079,
      entidadHabilitada: TMF,
      contratoUrl: 'https://aif2.cnv.gov.ar/Presentations/publicview/abc',
    }),
  ],
  entidades: [
    { id: 31349, denominacion: BBVA, estado: 'En Oferta Pública' },
    { id: 104772, denominacion: WISE, estado: 'En Oferta Pública' },
    { id: 85079, denominacion: TMF, estado: 'En Oferta Pública' },
    { id: 1, denominacion: 'Nueva Gerente S.A.', estado: 'En Oferta Pública' },
  ],
})

function alternativa(entidad, plan = null, extra = {}) {
  return crearAlternativaFal({
    entidad,
    nombreComercial: entidad,
    plan,
    ...extra,
  })
}

describe('registro CNV del FAL', () => {
  it('normaliza vehículos y arma el enlace a la ficha de la CNV', () => {
    expect(registro.vehiculos.map(v => v.numeroRegistro)).toEqual([
      6, 7, 75, 114,
    ])
    expect(registro.vehiculos[0]).toEqual({
      numeroRegistro: 6,
      serieId: 88948,
      denominacion:
        'FBA Fondo Común de Inversión Abierto de Asistencia Laboral I FCIA FAL',
      vehiculo: 'fci_abierto',
      entidadHabilitadaId: 31349,
      entidadHabilitada: 'BBVA ASSET MANAGEMENT ARGENTINA S.A.U.',
      fechaAutorizacion: '2026-09-30',
      enlace:
        'https://site.cnv.gov.ar/fondos-comunes/fondo-asistencia-laboral/detalles/88948',
      contratoUrl: null,
    })
    expect(registro.vehiculos[3]).toMatchObject({
      vehiculo: 'fideicomiso',
      denominacion: 'Fideicomiso Financiero Criteria FAL',
      enlace:
        'https://site.cnv.gov.ar/fideicomisos-financieros/fondo-asistencia-laboral/detalles/89108',
      contratoUrl: 'https://aif2.cnv.gov.ar/Presentations/publicview/abc',
    })
  })

  it('asocia marcas y conserva entidades sin vehículos', () => {
    const porId = Object.fromEntries(
      registro.entidadesHabilitadas.map(e => [e.id, e]),
    )

    expect(porId[31349]).toMatchObject({
      entidad: 'bbva',
      nombreComercial: 'BBVA',
      cantidadVehiculos: 2,
    })
    expect(porId[1]).toMatchObject({
      entidad: 'nueva-gerente-s-a',
      nombreComercial: 'Nueva Gerente S.A.',
      cantidadVehiculos: 0,
    })
  })

  it('rechaza un registro vacío o un tipo desconocido', () => {
    expect(() =>
      construirRegistroCnvFal({ instrumentos: [], entidades: [] }),
    ).toThrow()
    expect(() =>
      construirRegistroCnvFal({
        instrumentos: [
          instrumento({ tipoFAL: 'OTRO', serieID: 1, numeroFF: 1 }),
        ],
        entidades: [],
      }),
    ).toThrow()
  })

  it('vincula cada plan con su vehículo y completa datos faltantes', () => {
    const [falI, falII, wise, general, desconocida] =
      vincularAlternativasCnvFal(
        [
          alternativa('bbva', 'fal-i', { sociedadGerente: 'BBVA AM' }),
          alternativa('bbva', 'fal-ii'),
          alternativa('wise-capital', 'honorario-0'),
          alternativa('bbva'),
          alternativa('otra'),
        ],
        registro,
      )

    expect(falI.vehiculosCnv).toEqual([6])
    expect(falI.sociedadGerente).toBe('BBVA AM')
    expect(falII.vehiculosCnv).toEqual([7])
    expect(wise).toMatchObject({
      vehiculo: 'fci_abierto',
      sociedadGerente: 'WISE CAPITAL ASSET MANAGEMENT SA',
      vehiculosCnv: [75],
    })
    expect(general.vehiculosCnv).toEqual([6, 7])
    expect(desconocida.vehiculosCnv).toEqual([])
  })

  it('no adivina el vehículo de un plan nuevo cuando hay varios', () => {
    const [fila] = vincularAlternativasCnvFal(
      [alternativa('bbva', 'fal-nuevo')],
      registro,
    )

    expect(fila.vehiculosCnv).toEqual([])
    expect(fila.vehiculo).toBe('fci_abierto')
  })

  it('deja las alternativas sin vínculos si no hay registro', () => {
    const [fila] = vincularAlternativasCnvFal([alternativa('bbva')], null)
    expect(fila.vehiculosCnv).toEqual([])
  })
})
