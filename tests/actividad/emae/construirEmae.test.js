import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { FUENTE_EMAE } from '@/actividad/emae/catalogo.js'
import { construirEmae } from '@/actividad/emae/normalizacion/construirEmae.js'
import {
  filasGeneralDesdeSeries,
  filasSectoresDesdeSeries,
} from '@/actividad/emae/normalizacion/filasEmae.js'
import { periodoMensual } from '@/actividad/emae/normalizacion/periodos.js'
import {
  parsearLibroEmaeGeneral,
  parsearLibroEmaeSectores,
} from '@/actividad/emae/parseo/parsearEmae.js'
import {
  libroEmaeGeneralFixture,
  libroEmaeSectoresFixture,
} from './fixtures/libros.js'

const general = JSON.parse(
  await readFile(new URL('./fixtures/general.json', import.meta.url), 'utf8'),
)
const sectores = JSON.parse(
  await readFile(new URL('./fixtures/sectores.json', import.meta.url), 'utf8'),
)

describe('construcción de EMAE', () => {
  it('arma nivel general, sectores y metadatos', () => {
    const publicado = construirEmae(general, sectores, {
      actualizado: '2026-12-21',
    })

    expect(publicado.meta).toMatchObject({
      actualizado: '2026-12-21',
      anioBase: 2004,
      ultimoMes: '2026-09',
    })
    expect(publicado.meta.sectores.map(item => item.id)).toEqual([
      'A',
      'B',
      'T_S',
    ])
    expect(publicado.meta.sectores[0]).toEqual({
      id: 'A',
      nombre: 'Agricultura, ganadería, caza y silvicultura',
      nombreCorto: 'Agricultura',
    })

    expect(publicado.general.map(item => item.fecha)).toEqual([
      '2004-01',
      '2025-09',
      '2026-09',
    ])
    expect(publicado.general[0]).toEqual({
      fecha: '2004-01',
      original: 92.62750602691052,
      desestacionalizada: 96.1,
      tendenciaCiclo: 95.4,
      variacionInteranual: null,
      variacionMensual: null,
    })
    expect(publicado.general.at(-1)).toMatchObject({
      fecha: '2026-09',
      original: 149.8836064015637,
      variacionInteranual: -1.1999829914814963,
      variacionMensual: 1.076152728854618,
    })

    const pesca = publicado.sectores.find(
      item => item.fecha === '2026-09' && item.sectorId === 'B',
    )
    expect(pesca).toEqual({
      fecha: '2026-09',
      sectorId: 'B',
      sector: 'Pesca',
      indice: 148.18752386315794,
      variacionInteranual: -48.63050382889421,
    })
    expect(pesca).not.toHaveProperty('incidencia')

    const enero2004 = publicado.sectores.find(
      item => item.fecha === '2004-01' && item.sectorId === 'A',
    )
    expect(enero2004.variacionInteranual).toBeNull()
  })

  it('omite una serie del nivel general si INDEC no la publica', () => {
    const sinTendencia = general.filter(
      fila =>
        fila.tipo_de_indicador_descripcion !== 'Índice serie tendencia-ciclo',
    )
    const publicado = construirEmae(sinTendencia, sectores, {
      actualizado: '2026-12-21',
    })
    expect(publicado.general[0]).not.toHaveProperty('tendenciaCiclo')
    expect(publicado.meta.metodologia).toMatch(/tendenciaCiclo/)
  })

  it('formatea el período mensual AAAAMM', () => {
    expect(periodoMensual({ periodo: '202609' })).toBe('2026-09')
    expect(periodoMensual({ anio: 2004, mes: 1 })).toBe('2004-01')
  })

  it('arma la misma forma desde las planillas xls y calcula la m/m desestacionalizada', () => {
    const generalXls = parsearLibroEmaeGeneral(libroEmaeGeneralFixture())
    const sectoresXls = parsearLibroEmaeSectores(libroEmaeSectoresFixture())
    const publicado = construirEmae(
      filasGeneralDesdeSeries(generalXls),
      filasSectoresDesdeSeries(sectoresXls.sectores),
      {
        actualizado: '2026-12-21',
        fuente: FUENTE_EMAE,
        variacionMensualDesdeDesest: true,
      },
    )

    expect(publicado.meta).toMatchObject({
      fuente: FUENTE_EMAE,
      actualizado: '2026-12-21',
      ultimoMes: '2026-10',
    })
    expect(publicado.general.at(-1)).toMatchObject({
      fecha: '2026-10',
      original: 150.01754084220485,
      desestacionalizada: 152.1511612675318,
      variacionInteranual: -1.84247035630708,
    })
    const septiembre = publicado.general.find(item => item.fecha === '2026-09')
    const octubre = publicado.general.at(-1)
    expect(octubre.variacionMensual).toBeCloseTo(
      (octubre.desestacionalizada / septiembre.desestacionalizada - 1) * 100,
      10,
    )
    expect(publicado.general[0].variacionMensual).toBeNull()
    expect(publicado.meta.sectores.map(item => item.id)).toContain('T_S')

    const pesca = publicado.sectores.find(
      item => item.fecha === '2026-10' && item.sectorId === 'B',
    )
    expect(pesca).toEqual({
      fecha: '2026-10',
      sectorId: 'B',
      sector: 'Pesca',
      indice: 57.91661942365274,
      variacionInteranual: -51.1007304082835,
    })
  })
})
