import { describe, expect, it } from 'vitest'
import { construirIngresos } from '@/eph/normalizacion/construirIngresos.js'
import { elegirArchivoMasReciente } from '@/eph/extraccion/extraerIngresosEph.js'
import {
  PATRON_INFORME_INGRESOS,
  PATRON_SERIE_PC_FLIAR,
} from '@/eph/catalogo.js'
import {
  parsearInformeIngresos,
  parsearLibroDeciles,
  parsearSerieGini,
} from '@/eph/parseo/parsearIngresos.js'
import {
  libroGiniFixture,
  libroIndividualFixture,
  libroInformeAnchoFixture,
  libroInformeFixture,
  libroPerCapitaFixture,
  MUESTRA_DECILES_2026,
} from './fixtures/ingresos.js'

describe('distribución del ingreso EPH', () => {
  it('lee deciles per cápita e individuales con límites y participación', () => {
    const perCapita = parsearLibroDeciles(
      libroPerCapitaFixture(),
      'per-capita-familiar',
    )
    const individual = parsearLibroDeciles(
      libroIndividualFixture(),
      'individual',
    )

    expect(
      perCapita.deciles.find(
        fila => fila.periodo === '2026-T2' && fila.decil === 1,
      ),
    ).toMatchObject(MUESTRA_DECILES_2026.perCapitaDecil1)
    expect(perCapita.totales.find(fila => fila.periodo === '2016-T2')).toEqual({
      periodo: '2016-T2',
      anio: 2016,
      trimestre: 2,
      tipo: 'per-capita-familiar',
      ingresoMedio: 5752,
    })
    expect(individual.totales[0].ingresoMedio).toBe(1094136)
    expect(individual.deciles).toHaveLength(10)
  })

  it('lee Gini, brecha y mediana desde la serie y el informe', () => {
    const gini = parsearSerieGini(libroGiniFixture())
    expect(gini.get('2026-T2').gini).toBe(0.428)
    expect(gini.get('2016-T2').gini).toBe(0.427)

    const informe = parsearInformeIngresos(libroInformeFixture())
    expect(informe.brechas.get('2026-T2').brecha).toBe(13)
    expect(informe.medianas.get('2026-T2').ingresoMediano).toBe(500000)

    const ancho = parsearInformeIngresos(libroInformeAnchoFixture())
    expect(ancho.brechas.get('2026-T2').brecha).toBe(13)
    expect(ancho.medianas.get('2025-T4').ingresoMediano).toBe(450000)
  })

  it('publica desigualdad con Gini solo en per cápita familiar', () => {
    const perCapita = parsearLibroDeciles(
      libroPerCapitaFixture(),
      'per-capita-familiar',
    )
    const individual = parsearLibroDeciles(
      libroIndividualFixture(),
      'individual',
    )
    const informe = parsearInformeIngresos(libroInformeFixture())
    const publicado = construirIngresos(
      {
        deciles: [...perCapita.deciles, ...individual.deciles],
        totales: [...perCapita.totales, ...individual.totales],
        gini: parsearSerieGini(libroGiniFixture()),
        brechas: informe.brechas,
        medianas: informe.medianas,
        regiones: [],
      },
      { actualizado: '2026-12-21' },
    )

    expect(publicado.meta.ultimo.perCapitaFamiliar).toEqual({
      periodo: '2026-T2',
      tipo: 'per-capita-familiar',
      gini: 0.428,
      brecha: 13,
      ingresoMedio: 688496,
      ingresoMediano: 500000,
    })
    expect(publicado.meta.ultimo.individual.gini).toBeNull()
    expect(publicado.meta.ultimo.individual.brecha).toBeNull()
    expect(publicado.meta.ultimo.individual.ingresoMediano).toBeNull()
    expect(publicado.meta.ultimo.individual.ingresoMedio).toBe(1094136)
  })

  it('elige el archivo INDEC más reciente desde el HTML', () => {
    const html = `
      <a href="/ftp/cuadros/sociedad/pob_ingreso_pc_fliar_1t26.xls">old</a>
      <a href="/ftp/cuadros/sociedad/pob_ingreso_pc_fliar_2t26.xls">new</a>
      cuadros_informe_ingresos_06_26.xls
      cuadros_informe_ingresos_10_26.xls
    `
    expect(
      elegirArchivoMasReciente(html, PATRON_SERIE_PC_FLIAR, match => {
        return (2000 + Number(match[2])) * 10 + Number(match[1])
      }).archivo,
    ).toBe('pob_ingreso_pc_fliar_2t26.xls')
    expect(
      elegirArchivoMasReciente(html, PATRON_INFORME_INGRESOS, match => {
        return (2000 + Number(match[2])) * 100 + Number(match[1])
      }).archivo,
    ).toBe('cuadros_informe_ingresos_10_26.xls')
  })
})
