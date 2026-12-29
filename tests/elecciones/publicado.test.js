import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { rutaResultados } from '@/elecciones/guardado/guardarElecciones.js'
import { verificarResultados } from '@/elecciones/normalizacion/construirResultados.js'
import { PROVINCIALES_2023 } from '@/elecciones/provinciales2023.js'

const base = path.resolve('datos/v1/elecciones')
const leer = ruta =>
  JSON.parse(fs.readFileSync(path.join(base, ruta, 'index.json'), 'utf8'))

function votos(ruta, provinciaId, id) {
  const datos = leer(ruta)
  const area = provinciaId
    ? datos.resultados.find(item => item.provinciaId === provinciaId)
    : datos.nacional
  return area.agrupaciones.find(item => item.id === id).votos
}

describe.skipIf(!fs.existsSync(path.join(base, 'index.json')))(
  'published elections',
  () => {
    it('links every registry result to an existing file', () => {
      const registro = leer('')
      const ids = registro.map(item => item.id)
      expect(new Set(ids).size).toBe(ids.length)
      for (const eleccion of registro) {
        for (const { recuento, ruta } of eleccion.resultados) {
          const contenido = leer(ruta.replace('/v1/elecciones/', ''))
          expect(contenido.eleccionId).toBe(eleccion.id)
          expect(contenido.recuento).toBe(recuento)
        }
      }
    })

    it.skipIf(!fs.existsSync(path.join(base, PROVINCIALES_2023[0].id)))(
      'publishes the 2023 governor elections',
      () => {
        const registro = new Map(leer('').map(item => [item.id, item]))
        for (const item of PROVINCIALES_2023) {
          const eleccion = registro.get(item.id)
          expect(eleccion?.estado, item.id).toBe('realizada')
          expect(eleccion.resultados).toEqual(
            item.agrupaciones
              ? [
                  {
                    cargo: 'gobernador',
                    recuento: item.recuento,
                    ruta: `/v1${rutaResultados(item.id, 'gobernador', item.recuento)}`,
                  },
                ]
              : [],
          )
        }
      },
    )

    it('keeps 2023 agrupaciones within their totals', () => {
      let areas = 0
      for (const eleccion of leer('').filter(item => item.anio === 2023)) {
        for (const { ruta } of eleccion.resultados) {
          const relativa = ruta.replace('/v1/elecciones/', '')
          const provincias = leer(relativa)
          const departamentos = leer(`${relativa}/departamentos`)
          for (const area of [
            provincias.nacional,
            ...provincias.resultados,
            ...departamentos.resultados,
          ].filter(Boolean)) {
            areas++
            const etiqueta = `${ruta} ${area.provinciaId ?? 'nacional'}`
            for (const agrupacion of area.agrupaciones) {
              expect(agrupacion.porcentaje, etiqueta).toBeLessThanOrEqual(100)
            }
            if (area.votosPositivos != null) {
              const suma = area.agrupaciones.reduce(
                (total, item) => total + item.votos,
                0,
              )
              expect(suma, etiqueta).toBeLessThanOrEqual(area.votosPositivos)
            }
          }
        }
      }
      expect(areas).toBeGreaterThan(0)
    })

    it('has consistent totals in every results file', () => {
      let archivos = 0
      const provinciales = new Set(PROVINCIALES_2023.map(item => item.id))
      for (const eleccion of leer('')) {
        // Covered by provinciales2023.test.js.
        if (provinciales.has(eleccion.id)) continue
        for (const { cargo, recuento } of eleccion.resultados) {
          const ruta = `${eleccion.id}/resultados/${cargo}`
          const provincias = leer(ruta)
          const departamentos = leer(`${ruta}/departamentos`)
          expect(provincias.recuento).toBe(recuento)
          expect(departamentos.recuento).toBe(recuento)
          verificarResultados({ provincias, departamentos })
          expect(
            departamentos.resultados.every(item => item.departamentoId),
          ).toBe(true)
          archivos++
        }
      }
      expect(archivos).toBeGreaterThan(0)
    })

    it('matches published provisional figures', () => {
      const general2023 = '2023-nacional-general/resultados/presidente'
      expect(votos(general2023, null, '134')).toBe(9645983)
      expect(votos(general2023, null, '135')).toBe(7884336)
      expect(
        votos('2023-nacional-balotaje/resultados/presidente', null, '135'),
      ).toBe(14476462)
      expect(
        votos('2019-nacional-general/resultados/presidente', null, '136'),
      ).toBe(12473709)
      expect(
        votos('2015-nacional-balotaje/resultados/presidente', null, '0135'),
      ).toBe(12903301)
      const ba = leer(
        '2025-nacional-general/resultados/diputado-nacional',
      ).resultados.find(item => item.provinciaId === '06')
      expect(ba.agrupaciones.slice(0, 2).map(item => item.votos)).toEqual([
        3605127, 3558527,
      ])
    })
  },
)
