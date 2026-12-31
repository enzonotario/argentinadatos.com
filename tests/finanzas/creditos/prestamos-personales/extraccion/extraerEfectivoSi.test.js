import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { parsearEfectivoSi } from '@/finanzas/creditos/prestamos-personales/extraccion/extraerEfectivoSi.js'

const fixturesDir = join(dirname(fileURLToPath(import.meta.url)), '../fixtures')
const html = readFileSync(join(fixturesDir, 'efectivo-si.html'), 'utf8')

describe('parsearEfectivoSi', () => {
  it('extrae las líneas vigentes, sin refinanciaciones ni filas comentadas', () => {
    const ofertas = parsearEfectivoSi(html)

    expect(ofertas.map(o => [o.producto, o.tna, o.tea, o.cftTea])).toEqual([
      ['Préstamo por descuento de haberes', 1.39, 2.7291, 3.8325],
      ['Préstamo ANSES', 1.445, 2.9174, 4.1227],
      ['Anticipo recurrente', 1.145, 1.987, 2.7139],
    ])
    expect(ofertas[0]).toMatchObject({
      entidad: 'EFECTIVOSI',
      nombreComercial: 'Efectivo Sí',
      metadata: {
        plazoMesesEjemplo: 12,
        plazoMaxMeses: 60,
        montoMax: 10000000,
        cargoCancelacionAnticipada: 0.1,
      },
    })
    expect(ofertas[2].metadata).toMatchObject({
      plazoMesesEjemplo: 1,
      plazoMaxMeses: 1,
      cargoCancelacionAnticipada: 0,
    })
  })

  it('devuelve vacío si cambia la tabla', () => {
    expect(parsearEfectivoSi('<h1>PRÉSTAMOS PERSONALES</h1>')).toEqual([])
    expect(parsearEfectivoSi(html.replace('>TNA<', '>Otra<'))).toEqual([])
  })
})
