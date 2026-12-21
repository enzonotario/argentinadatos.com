import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { construirIpi } from '@/actividad/ipi/normalizacion/construirIpi.js'
import { periodoMensual } from '@/actividad/emae/normalizacion/periodos.js'

const manufacturero = JSON.parse(
  await readFile(
    new URL('./fixtures/manufacturero.json', import.meta.url),
    'utf8',
  ),
)
const minero = JSON.parse(
  await readFile(new URL('./fixtures/minero.json', import.meta.url), 'utf8'),
)

describe('construcción de IPI', () => {
  it('arma nivel general, aperturas y metadatos', () => {
    const publicado = construirIpi(manufacturero, minero, {
      actualizado: '2026-12-21',
    })

    expect(publicado.meta).toMatchObject({
      actualizado: '2026-12-21',
      anioBase: { manufacturero: 2004, minero: 2016 },
      ultimoMes: { manufacturero: '2026-10', minero: '2026-10' },
    })
    expect(publicado.meta.manufacturero.map(item => item.id)).toEqual([
      '15',
      '15111',
      '25110',
      '29',
      'D',
    ])
    expect(
      publicado.meta.manufacturero.find(item => item.id === '15111'),
    ).toMatchObject({
      nivel: 'rama',
      parentId: '15',
    })

    expect(publicado.manufacturero.map(item => item.fecha)).toEqual([
      '2016-01',
      '2025-09',
      '2025-10',
      '2026-10',
    ])
    expect(publicado.manufacturero[0]).toMatchObject({
      fecha: '2016-01',
      variacionInteranual: null,
      variacionMensual: null,
    })
    expect(publicado.manufacturero.at(-1)).toMatchObject({
      fecha: '2026-10',
      original: 123.04260353201207,
      variacionInteranual: -2.687873764546538,
      variacionMensual: 0.6840070422534872,
    })

    const alimentos = publicado.manufactureroDivisiones.find(
      item => item.fecha === '2026-10' && item.divisionId === '15',
    )
    expect(alimentos).toMatchObject({
      fecha: '2026-10',
      divisionId: '15',
      division: 'Alimentos y bebidas',
      nivel: 'division',
      parentId: 'D',
    })
    expect(Number.isFinite(alimentos.indice)).toBe(true)
    expect(Number.isFinite(alimentos.variacionInteranual)).toBe(true)

    const neumaticos = publicado.manufactureroDivisiones.find(
      item => item.fecha === '2026-10' && item.divisionId === '25110',
    )
    expect(neumaticos.indice).toBeNull()

    expect(publicado.minero.at(-1)).toMatchObject({
      fecha: '2026-10',
      original: 153.49756689661135,
      variacionInteranual: 8.820857389629055,
    })

    const petroleo = publicado.mineroDesglose.find(
      item => item.fecha === '2026-10' && item.division === 'Petróleo crudo',
    )
    expect(petroleo).toMatchObject({
      nivel: 'rama',
      parentId: '06 y 09.1|12010/20 y 86221',
    })
    expect(Number.isFinite(petroleo.variacionInteranual)).toBe(true)

    const litio = publicado.meta.minero.find(item =>
      item.nombre.startsWith('Carbonato de litio'),
    )
    expect(litio).toMatchObject({
      nivel: 'rama',
      parentId: '08.912|16193/4/5/6 y 16399',
    })
  })

  it('omite una serie del nivel general si INDEC no la publica', () => {
    const sinTendencia = manufacturero.filter(
      fila => fila.serie !== 'Serie tendencia-ciclo',
    )
    const publicado = construirIpi(sinTendencia, minero, {
      actualizado: '2026-12-21',
    })
    expect(publicado.manufacturero[0]).not.toHaveProperty('tendenciaCiclo')
    expect(publicado.meta.metodologia).toMatch(/tendenciaCiclo/)
  })

  it('reutiliza el formateo mensual de EMAE', () => {
    expect(periodoMensual({ periodo: '202610' })).toBe('2026-10')
  })
})
