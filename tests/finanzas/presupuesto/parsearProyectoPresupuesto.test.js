import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  parsearFinalidadArchivo,
  parsearIncisosArchivo,
  parsearRecursosArchivo,
} from '@/finanzas/presupuesto/proyecto/parseo/parsearProyecto.js'
import {
  decodificarTexto,
  parsearCsvProyecto,
  parsearMontoPesos,
} from '@/finanzas/presupuesto/proyecto/parseo/tabla.js'

const fixtures = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  'fixtures',
)

describe('budget bill amount parser', () => {
  it('reads thousands dots and plain peso amounts', () => {
    expect(parsearMontoPesos('253.642.455')).toBe(253642455)
    expect(parsearMontoPesos('15116370938')).toBe(15116370938)
    expect(parsearMontoPesos(2027)).toBe(2027)
  })
})

describe('parsearFinalidadArchivo', () => {
  it('parses a latin-1 CSV with quoted headers and double spaces', async () => {
    const ruta = path.join(fixtures, 'proyecto-funcion-latin1.csv')
    const texto = decodificarTexto(fs.readFileSync(ruta))
    expect(texto).toContain('Código de  Jurisdicción')

    const parsed = await parsearFinalidadArchivo(ruta)
    expect(parsed.gastoTotal).toBe(17117.3709)
    expect(parsed.jurisdicciones.map(item => item.id)).toEqual([
      '1',
      '40',
      '91',
    ])
    expect(parsed.jurisdicciones[1].nombre).toBe(
      'Ministerio de Justicia y Derechos Humanos',
    )
    expect(parsed.finalidades.find(item => item.id === 1).funciones[0]).toEqual(
      {
        id: 1,
        nombre: 'Legislativa',
        credito: 15116.3709,
      },
    )
    expect(
      parsed.finalidades.find(item => item.id === 9).funciones[0].nombre,
    ).toBe('OTROS')
  })
})

describe('parsearRecursosArchivo', () => {
  it('parses a UTF-8 BOM CSV and unwraps a fully quoted row', async () => {
    const ruta = path.join(fixtures, 'proyecto-recursos-utf8-bom.csv')
    const buffer = fs.readFileSync(ruta)
    expect(buffer[0]).toBe(0xef)
    const filas = parsearCsvProyecto(decodificarTexto(buffer))
    expect(filas).toHaveLength(3)
    expect(filas[1]['Descripción Jurisdicción']).toContain(
      'Ministerio de Relaciones Exteriores',
    )

    const parsed = await parsearRecursosArchivo(ruta)
    expect(parsed.tipos).toEqual([
      {
        id: '11',
        nombre: 'Ingresos impositivos',
        monto: 2474.8378,
      },
    ])
    expect(parsed.recursosTotal).toBe(2474.8378)
    expect(parsed.figurativas).toBe(500)
  })
})

describe('parsearIncisosArchivo', () => {
  it('parses an XLSX with title rows and unaccented headers', async () => {
    const parsed = await parsearIncisosArchivo(
      path.join(fixtures, 'proyecto-partida.xlsx'),
    )
    expect(parsed.gastoTotal).toBe(238310.0147)
    expect(parsed.incisos).toEqual([
      { id: '1', nombre: 'Gastos en personal', credito: 236810.0147 },
      { id: '5', nombre: 'Transferencias', credito: 1500 },
    ])
  })
})
