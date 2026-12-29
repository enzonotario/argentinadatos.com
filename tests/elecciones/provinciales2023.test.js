import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { PROVINCIAS } from '@/elecciones/catalogo.js'
import { registroElecciones } from '@/elecciones/normalizacion/construirElecciones.js'
import {
  TOLERANCIA_PORCENTAJE,
  discrepanciasProvinciales,
  resultadosProvinciales2023,
  verificarProvinciales,
} from '@/elecciones/normalizacion/construirProvinciales.js'
import { porcentaje } from '@/elecciones/normalizacion/construirResultados.js'
import { PROVINCIALES_2023 } from '@/elecciones/provinciales2023.js'

const fixtures = path.resolve('tests/elecciones/fixtures/provinciales2023')
const texto = nombre =>
  fs.readFileSync(path.join(fixtures, `${nombre}.txt`), 'utf8')

const conResultados = PROVINCIALES_2023.filter(item => item.agrupaciones)

// Reads every number of a source excerpt, accepting both 1.234 and 1,234
// thousands separators and both decimal marks.
function numeros(contenido) {
  const valores = new Set()
  for (const token of contenido.match(/\d+(?:[.,]\d+)*/g) ?? []) {
    if (/^\d{1,3}([.,]\d{3})+$/.test(token)) {
      valores.add(Number(token.replace(/[.,]/g, '')))
    }
    valores.add(Number(token.replace(',', '.')))
  }
  return valores
}

const plano = contenido => contenido.replace(/\s+/g, ' ')

// Known discrepancies printed by the sources.
const DISCREPANCIAS = {
  salta: ['positivos', 'votantes'],
  chubut: ['votantes'],
  'santa-cruz': ['votantes'],
}

describe('2023 governor elections', () => {
  it('covers every district that elected a governor in 2023', () => {
    const ids = registroElecciones().map(item => item.id)
    expect(new Set(ids).size).toBe(ids.length)
    const gobernaciones = registroElecciones()
      .filter(
        item =>
          item.anio === 2023 &&
          item.tipo === 'general' &&
          item.cargos.includes('gobernador'),
      )
      .map(item => item.provincia.slug)
      .sort()
    const esperadas = PROVINCIAS.map(item => item.slug)
      .filter(slug => !['corrientes', 'santiago-del-estero'].includes(slug))
      .sort()
    expect(gobernaciones).toEqual(esperadas)
  })

  it('uses official sources and held dates', () => {
    for (const item of PROVINCIALES_2023) {
      expect(item.fecha).toMatch(/^2023-\d{2}-\d{2}$/)
      expect(new Date(item.fecha).getUTCDay()).toBe(0)
      for (const fuente of [item.fuente, item.fuenteDepartamentos]) {
        if (!fuente) continue
        expect(fuente.url).toMatch(/^https:\/\/[^/]+\.(gob|gov)\.ar\//)
      }
    }
  })

  it('matches the numbers printed by each source', () => {
    for (const item of conResultados) {
      const contenido = texto(item.slug)
      const valores = numeros(contenido)
      const presentes = []
      for (const [campo, valor] of Object.entries(item.area)) {
        presentes.push([campo, valor])
      }
      for (const agrupacion of item.agrupaciones) {
        for (const fila of [agrupacion, ...(agrupacion.listas ?? [])]) {
          presentes.push([fila.nombre, fila.votosImpresos ?? fila.votos])
          if (fila.impreso != null) presentes.push([fila.nombre, fila.impreso])
        }
      }
      const faltantes = presentes.filter(([, valor]) => !valores.has(valor))
      if (item.slug === 'chaco') {
        // Scanned page: only part of its text layer is readable.
        expect(valores.has(item.area.votosPositivos)).toBe(true)
        expect(valores.has(item.area.electores)).toBe(true)
        expect(valores.has(item.area.votantes)).toBe(true)
        continue
      }
      expect(faltantes, item.slug).toEqual([])
    }
  })

  it('matches the candidates printed by each source', () => {
    for (const item of conResultados) {
      const contenido = plano(
        texto(item.slug) +
          (item.slug === 'mendoza' ? texto('mendoza-departamentos') : ''),
      )
      for (const agrupacion of item.agrupaciones) {
        for (const fila of [agrupacion, ...(agrupacion.listas ?? [])]) {
          if (fila.candidato)
            expect(contenido, item.slug).toContain(fila.candidato)
        }
      }
    }
  })

  it('takes the count type from the source footnote', () => {
    for (const item of conResultados) {
      const nota = texto(item.slug).match(/escrutinio (definitivo|provisorio)/i)
      if (nota) expect(item.recuento, item.slug).toBe(nota[1].toLowerCase())
    }
  })

  it('matches the department figures of their sources', () => {
    const mendoza = PROVINCIALES_2023.find(item => item.slug === 'mendoza')
    const paginas = texto('mendoza-departamentos').split('\f').map(numeros)
    expect(paginas).toHaveLength(mendoza.departamentos.length)
    for (const departamento of mendoza.departamentos) {
      const pagina = paginas.find(valores =>
        valores.has(departamento.area.electores),
      )
      for (const valor of [
        ...Object.values(departamento.area),
        ...departamento.votos,
      ]) {
        expect(pagina.has(valor), `${departamento.nombre} ${valor}`).toBe(true)
      }
    }

    const entreRios = PROVINCIALES_2023.find(item => item.slug === 'entre-rios')
    const filas = texto('entre-rios').split('\n')
    for (const departamento of entreRios.departamentos) {
      const fila = filas.find(linea =>
        linea.startsWith(`${departamento.nombre} |`),
      )
      const valores = numeros(fila)
      for (const valor of [
        ...Object.values(departamento.area),
        ...departamento.votos,
      ]) {
        expect(valores.has(valor), `${departamento.nombre} ${valor}`).toBe(true)
      }
    }
  })

  it('only has the known source discrepancies', () => {
    for (const item of conResultados) {
      const discrepancias = discrepanciasProvinciales(item)
      const propias = discrepancias.filter(discrepancia => {
        if (!item.baseImpresa || discrepancia.tipo !== 'porcentaje') return true
        return (
          Math.abs(discrepancia.sobreBaseImpresa - discrepancia.impreso) >
          TOLERANCIA_PORCENTAJE
        )
      })
      expect(
        propias.map(discrepancia => discrepancia.tipo),
        item.slug,
      ).toEqual(DISCREPANCIAS[item.slug] ?? [])
      expect(() => verificarProvinciales(item)).not.toThrow()
    }
  })

  it('publishes nulls for missing fields and recomputed percentages', () => {
    const resultados = resultadosProvinciales2023()
    expect(resultados).toHaveLength(conResultados.length)
    for (const { provincias, departamentos } of resultados) {
      const [area] = provincias.resultados
      expect(area.votosComando).toBeNull()
      expect(departamentos.recuento).toBe(provincias.recuento)
      expect(provincias.basePorcentaje).toBe('votos-positivos')
      expect(departamentos.basePorcentaje).toBe('votos-positivos')
      for (const parte of [area, ...departamentos.resultados]) {
        expect(parte.porcentajeEnBlanco).toBeNull()
        const positivos =
          parte.votosPositivos ??
          parte.agrupaciones.reduce((suma, item) => suma + item.votos, 0)
        for (const agrupacion of parte.agrupaciones) {
          expect(agrupacion.porcentaje).toBe(
            porcentaje(agrupacion.votos, positivos),
          )
        }
      }
    }
    const porId = id =>
      resultados.find(item => item.eleccionId === id).provincias.resultados[0]
    expect(porId('2023-la-pampa-general')).toMatchObject({
      electores: null,
      mesas: 889,
    })
    const figueroa = porId('2023-neuquen-general').agrupaciones[0]
    expect(figueroa.candidato).toBe('Rolando Figueroa')
    expect(figueroa.listas).toHaveLength(9)
    expect(porId('2023-formosa-general').agrupaciones[1]).toMatchObject({
      candidato: 'Fernando Carbajal',
      votos: 67794,
      porcentaje: 20.24,
    })
    expect(porId('2023-cordoba-general').agrupaciones[0].porcentaje).toBe(44.97)
    expect(porId('2023-santa-fe-general').agrupaciones[0].porcentaje).toBe(
      58.47,
    )
  })
})
