import { describe, expect, it } from 'vitest'
import { construirConsumo } from '@/consumo/normalizacion/construirConsumo.js'
import { parsearLibroAutoservicios } from '@/consumo/parseo/parsearEncuesta.js'
import { parsearLibroSupermercados } from '@/consumo/parseo/parsearEncuesta.js'
import {
  libroAutoserviciosFixture,
  libroSupermercadosFixture,
} from './fixtures/libros.js'

describe('cuadros de supermercados y mayoristas', () => {
  it('lee totales, rubros, medios, canal y jurisdicciones', () => {
    const supermercados = parsearLibroSupermercados(libroSupermercadosFixture())
    const autoservicios = parsearLibroAutoservicios(
      libroAutoserviciosFixture({ canalSecreto: true }),
    )
    const construido = construirConsumo(
      { supermercados, autoservicios },
      { actualizado: '2026-12-20' },
    )

    expect(construido.meta.unidad).toBe('miles de pesos')
    expect(construido.meta.periodoDesde).toBe('2017-01-01')
    expect(construido.meta.periodoHasta).toBe('2026-09-01')
    expect(construido.meta.jurisdicciones.map(item => item.id)).toContain('02')
    expect(construido.meta.jurisdicciones.map(item => item.id)).toContain(
      'gba-24',
    )
    expect(construido.ventas.at(-1)).toMatchObject({
      fecha: '2026-09-01',
      ventasCorrientes: 2453750417,
      ventasConstantes: 20143442,
    })
    expect(construido.ventas.at(-1).mediosDePago.efectivo).toBe(430720083)
    expect(construido.ventas.at(-1).canal.online).toBe(81303473)
    expect(construido.meta.ultimo.variacionInteranualConstantes).toBe(-3)

    const caba = construido.provincias.find(
      fila => fila.fecha === '2026-09-01' && fila.jurisdiccionId === '02',
    )
    expect(caba).toMatchObject({
      ventasCorrientes: 442546963,
      bocas: 938,
      superficie: 452676,
    })
    expect(construido.mayoristas.at(-1).canal.salon).toBeNull()
    expect(construido.mayoristas.at(-1).rubros.almacen).toBeGreaterThan(0)
    expect(
      construido.meta.autoserviciosMayoristas.rubros.map(item => item.id),
    ).not.toContain('alimentos-preparados-rotiseria')
  })

  it('deja null un rubro confidencial y falla si falta una jurisdicción', () => {
    const conSecreto = parsearLibroSupermercados(
      libroSupermercadosFixture({ secretoRubroCaba: true }),
    )
    const caba = conSecreto.cuadro5.porJurisdiccion.find(
      fila => fila.jurisdiccionId === '02' && fila.fecha === '2026-09-01',
    )
    expect(caba.rubros.otros).toBeNull()

    expect(() =>
      parsearLibroSupermercados(
        libroSupermercadosFixture({ omitirJurisdiccion: '94' }),
      ),
    ).toThrow(/Missing jurisdictions: 94/)
  })
})
