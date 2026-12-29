import fs from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PROVINCIAS, provinciaPorDistrito } from '@/elecciones/catalogo.js'
import {
  SECCIONES_A_DEPARTAMENTOS,
  SECCIONES_SANTA_FE_DESDE_2023,
  departamentoDeSeccion,
} from '@/elecciones/normalizacion/seccionesDepartamentos.js'

const leer = ruta =>
  JSON.parse(fs.readFileSync(`datos/v1/geo/${ruta}/index.json`, 'utf8'))
const departamentos = new Map(
  leer('departamentos/indice').departamentos.map(item => [item.id, item]),
)

describe('DINE section to department crosswalk', () => {
  it('uses the province ids and names of /v1/geo', () => {
    const geo = leer('provincias').features.map(item => item.properties)
    expect(PROVINCIAS.map(({ id, nombre }) => ({ id, nombre }))).toEqual(
      geo.map(({ id, nombre }) => ({ id, nombre })),
    )
  })

  it('maps every section to a department of the same province', () => {
    const tablas = [
      ...Object.entries(SECCIONES_A_DEPARTAMENTOS),
      [21, SECCIONES_SANTA_FE_DESDE_2023],
    ]
    for (const [distrito, tabla] of tablas) {
      for (const id of Object.values(tabla)) {
        expect(departamentos.get(id)?.provinciaId).toBe(
          provinciaPorDistrito(distrito).id,
        )
      }
    }
  })

  it('covers every department except Islas del Atlántico Sur', () => {
    const usados = new Set(
      Object.values(SECCIONES_A_DEPARTAMENTOS).flatMap(Object.values),
    )
    const faltantes = [...departamentos.keys()].filter(id => !usados.has(id))
    expect(faltantes).toEqual(['94021'])
    expect(new Set(Object.values(SECCIONES_SANTA_FE_DESDE_2023)).size).toBe(19)
  })

  it('handles padded ids, split sections and the Santa Fe renumbering', () => {
    expect(departamentoDeSeccion('02', '061', 2013)).toBe('06427')
    expect(departamentoDeSeccion(1, 1, 2025)).toBe('02007')
    expect(departamentoDeSeccion(2, 27, 2011)).toBe('06182')
    expect(departamentoDeSeccion(12, 8, 2011)).toBe('46028')
    expect(departamentoDeSeccion(8, 2, 2011)).toBe('30084')
    expect(departamentoDeSeccion(21, 1, 2021)).toBe('82007')
    expect(departamentoDeSeccion(21, 1, 2023)).toBe('82063')
    expect(departamentoDeSeccion(21, 14, 2011)).toBe('82084')
    expect(departamentoDeSeccion(21, 14, 2025)).toBe('82014')
    expect(departamentoDeSeccion(21, 22, 2023)).toBeNull()
    expect(departamentoDeSeccion(2, 999, 2023)).toBeNull()
  })
})
