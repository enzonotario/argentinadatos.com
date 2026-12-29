import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { verificarResultados } from '@/elecciones/normalizacion/construirResultados.js'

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
    it('has consistent totals in every results file', () => {
      let archivos = 0
      for (const eleccion of leer('')) {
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
