import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const rutaGeneral = path.resolve('datos/v1/finanzas/indices/sipm/index.json')
const rutaAperturas = path.resolve(
  'datos/v1/finanzas/indices/sipm/aperturas/index.json',
)
const rutaMeta = path.resolve('datos/v1/finanzas/indices/sipm/meta/index.json')
const rutaRecientes = path.resolve(
  'datos/v1/finanzas/indices/sipm/aperturas/recientes/index.json',
)

describe('SIPM publicado', () => {
  it.skipIf(
    !fs.existsSync(rutaGeneral) ||
      !fs.existsSync(rutaAperturas) ||
      !fs.existsSync(rutaMeta) ||
      !fs.existsSync(rutaRecientes),
  )(
    'replica la variación mensual del IPIM y cubre el catálogo en el último mes',
    () => {
      const general = JSON.parse(fs.readFileSync(rutaGeneral, 'utf8'))
      const aperturas = JSON.parse(fs.readFileSync(rutaAperturas, 'utf8'))
      const meta = JSON.parse(fs.readFileSync(rutaMeta, 'utf8'))

      expect(general[0].fecha).toBe('2015-12')
      const ultimoMes = meta.ultimoMes
      const ipim = general.find(
        fila => fila.fecha === ultimoMes && fila.indice === 'ipim',
      )
      expect(ipim).toBeTruthy()
      expect(Number.isFinite(ipim.variacionMensual)).toBe(true)
      expect(Number.isFinite(ipim.variacionInteranual)).toBe(true)

      if (ultimoMes === '2026-11') {
        expect(ipim.variacionMensual).toBe(0)
        expect(ipim.variacionInteranual).toBe(27.7)
      }

      const idsCatalogo = meta.catalogo
        .filter(item => item.nivel !== 'general')
        .map(item => item.id)
      expect(idsCatalogo.length).toBeGreaterThanOrEqual(100)
      for (const indice of ['ipim', 'ipib', 'ipp']) {
        const presentes = new Set(
          aperturas
            .filter(fila => fila.fecha === ultimoMes && fila.indice === indice)
            .map(fila => fila.aperturaId),
        )
        const esperados = idsCatalogo.filter(id => {
          if (indice !== 'ipp') return true
          return id !== 'origen-i' && id !== 'sector-3'
        })
        expect([...presentes].sort()).toEqual([...esperados].sort())
      }

      const recientes = JSON.parse(fs.readFileSync(rutaRecientes, 'utf8'))
      const meses = [...new Set(recientes.map(fila => fila.fecha))]
      expect(meses).toHaveLength(25)
      expect(meses.at(-1)).toBe(ultimoMes)
      expect(fs.statSync(rutaRecientes).size).toBeLessThan(
        fs.statSync(rutaAperturas).size,
      )

      for (const id of idsCatalogo) {
        expect(id).toMatch(/^[a-z0-9-]+$/)
        const rutaSerie = path.resolve(
          `datos/v1/finanzas/indices/sipm/aperturas/${id}/index.json`,
        )
        expect(fs.existsSync(rutaSerie)).toBe(true)
      }
      const serieNacionales = JSON.parse(
        fs.readFileSync(
          path.resolve(
            'datos/v1/finanzas/indices/sipm/aperturas/origen-n/index.json',
          ),
          'utf8',
        ),
      )
      expect(Object.keys(serieNacionales[0]).sort()).toEqual([
        'fecha',
        'indice',
        'valor',
        'variacionInteranual',
        'variacionMensual',
      ])
      expect(new Set(serieNacionales.map(fila => fila.indice))).toEqual(
        new Set(['ipib', 'ipim', 'ipp']),
      )
    },
  )
})
