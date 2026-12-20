import { describe, expect, it } from 'vitest'
import { areasPublicadasCuadro } from '@/eph/normalizacion/areas.js'
import { combinarPobreza } from '@/eph/normalizacion/combinarEph.js'
import {
  construirMercado,
  construirPobreza,
} from '@/eph/normalizacion/construirEph.js'
import { elegirCuadroMasReciente } from '@/eph/extraccion/extraerCuadrosEph.js'
import { parsearLibroMercado } from '@/eph/parseo/parsearMercado.js'
import { parsearLibroPobreza } from '@/eph/parseo/parsearPobreza.js'
import { PATRON_CUADRO_MERCADO, PATRON_CUADRO_POBREZA } from '@/eph/catalogo.js'
import { libroMercadoFixture, libroPobrezaFixture } from './fixtures/cuadros.js'

describe('cuadros EPH por aglomerado', () => {
  it('lee pobreza por nombre normalizado y deja null donde INDEC no publica', () => {
    const filas = parsearLibroPobreza(libroPobrezaFixture())
    const resistencia = filas.find(
      fila => fila.area_geografica_cod === 8 && fila.semestre === 2,
    )
    expect(resistencia.tasa_pobreza_personas).toBeNull()
    expect(resistencia.tasa_pobreza_hogares).toBeNull()

    const publicado = construirPobreza(filas, { actualizado: '2026-12-20' })
    const ids = publicado.resumen.aglomerados.map(item => item.id)
    expect(ids).toContain('00')
    expect(ids).toContain('gba')
    expect(ids).toContain('08')
    expect(ids).toContain('32')
    expect(ids).not.toContain('01')
    expect(publicado.resumen.aglomerados).toHaveLength(
      areasPublicadasCuadro().length,
    )
    expect(
      publicado.resumen.aglomerados.find(item => item.id === '08').ultimo,
    ).toEqual({
      periodo: '2026-S1',
      pobrezaPersonas: 48.6,
      pobrezaHogares: 40.3,
      indigenciaPersonas: 48.6,
      indigenciaHogares: 40.3,
    })
  })

  it('falla si falta el nombre de un aglomerado publicado', () => {
    expect(() =>
      parsearLibroPobreza(libroPobrezaFixture({ omitir: '13' })),
    ).toThrow(/missing aglomerado names: 13 Gran Córdoba/)
    expect(() =>
      parsearLibroMercado(libroMercadoFixture({ omitir: '32' })),
    ).toThrow(/missing aglomerado names: 32 Ciudad Autónoma de Buenos Aires/)
  })

  it('lee mercado por aglomerado y redondea tasas a un decimal', () => {
    const filas = parsearLibroMercado(libroMercadoFixture())
    const caba = filas.find(
      fila =>
        fila.area_geografica_cod === 32 &&
        fila.trimestre === 3 &&
        fila.anio === 2026,
    )
    expect(caba.tasa_de_actividad).toBe(57.1)
    expect(caba.tasa_de_empleo_informal).toBeNull()

    const redondeo = filas.find(
      fila =>
        fila.area_geografica_cod === 13 &&
        fila.anio === 2019 &&
        fila.trimestre === 3,
    )
    expect(redondeo.tasa_de_actividad).toBe(46.1)

    const resistencia = filas.find(
      fila =>
        fila.area_geografica_cod === 8 &&
        fila.anio === 2019 &&
        fila.trimestre === 3,
    )
    expect(resistencia.tasa_de_actividad).toBeNull()

    const publicado = construirMercado(filas, { actualizado: '2026-12-20' })
    expect(
      publicado.resumen.aglomerados.find(item => item.id === '26').nombre,
    ).toBe('San Luis - El Chorrillo')
    expect(publicado.series.some(item => item.aglomeradoId === 'gba')).toBe(
      true,
    )
  })

  it('prioriza la API para el total y conserva el resto de los cuadros', () => {
    const cuadros = parsearLibroPobreza(libroPobrezaFixture())
    const combinadas = combinarPobreza(
      [
        {
          area_geografica_nom: 'T_31_A',
          area_geografica_cod: null,
          periodo: '20261S',
          anio: 2026,
          semestre: 1,
          tasa_pobreza_hogares: 24.4,
          tasa_pobreza_personas: 32.3,
          tasa_indigencia_hogares: 5.6,
          tasa_indigencia_personas: 7.5,
        },
      ],
      cuadros,
    )
    const publicado = construirPobreza(combinadas)
    expect(
      publicado.resumen.aglomerados.find(item => item.id === '00').ultimo
        .pobrezaPersonas,
    ).toBe(32.3)
    expect(
      publicado.resumen.aglomerados.find(item => item.id === '08').ultimo
        .pobrezaPersonas,
    ).toBe(48.6)
  })

  it('elige el cuadro INDEC más reciente desde el HTML de la página', () => {
    const html = `
      <a href="/ftp/cuadros/sociedad/cuadros_informe_pobreza_03_26.xls">old</a>
      <a href="/ftp/cuadros/sociedad/cuadros_informe_pobreza_09_26.xls">new</a>
    `
    expect(elegirCuadroMasReciente(html, PATRON_CUADRO_POBREZA).archivo).toBe(
      'cuadros_informe_pobreza_09_26.xls',
    )
    expect(
      elegirCuadroMasReciente(
        'cuadros_eph_informe_09_26.xls cuadros_eph_informe_12_26.xls',
        PATRON_CUADRO_MERCADO,
      ).archivo,
    ).toBe('cuadros_eph_informe_12_26.xls')
  })
})
