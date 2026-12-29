import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { cargoDesdeDine } from '@/elecciones/catalogo.js'
import { extraerDine } from '@/elecciones/extraccion/extraerDine.js'
import {
  construirResultados,
  resultadosVacios,
  verificarResultados,
} from '@/elecciones/normalizacion/construirResultados.js'
import { crearColores } from '@/elecciones/parseo/parsearAnexos.js'
import { parsearLineaCsv } from '@/elecciones/parseo/parsearCsv.js'
import { parsearResultados } from '@/elecciones/parseo/parsearResultados.js'
import {
  COLUMNAS,
  ORIGEN,
  csv,
  fila,
  filasFixture,
  flujo,
  zip,
} from './fixtures/dine.js'

const departamentosGeo = new Map(
  JSON.parse(
    fs.readFileSync('datos/v1/geo/departamentos/indice/index.json', 'utf8'),
  ).departamentos.map(item => [item.id, item]),
)

async function construir(filas, origen = ORIGEN) {
  const extraido = await parsearResultados(flujo(csv(filas)), origen)
  const resultados = construirResultados(
    origen,
    { ...extraido, colores: crearColores(), ambitos: new Map() },
    { departamentosGeo, actualizado: '2026-12-29' },
  )
  return { ...extraido, resultados }
}

describe('DINE results parsing', () => {
  it('parses quoted, mixed and escaped CSV lines', () => {
    expect(parsearLineaCsv('"a","b,c",""')).toEqual(['a', 'b,c', ''])
    expect(parsearLineaCsv('2023,"GENERAL",,"x"')).toEqual([
      '2023',
      'GENERAL',
      '',
      'x',
    ])
    expect(parsearLineaCsv('"a""b",1')).toEqual(['a"b', '1'])
    expect(parsearLineaCsv('"open,1')).toBeNull()
  })

  it('maps cargos explicitly and fails on unknown ones', () => {
    expect(cargoDesdeDine('PRESIDENTE Y VICE', '1')).toBe('presidente')
    expect(cargoDesdeDine('JEFE/A DE GOBIERNO', '4')).toBe('gobernador')
    expect(cargoDesdeDine('INTENDENTE', '7')).toBeNull()
    expect(() => cargoDesdeDine('REY', '1')).toThrow(/Unknown DINE cargo/)
    expect(() => cargoDesdeDine('PRESIDENTE', '3')).toThrow(/does not match/)
  })

  it('counts each mesa once and aggregates PASO lists', async () => {
    const { resultados, informe } = await construir(filasFixture())
    const presidente = resultados.find(item => item.cargo === 'presidente')
    const nacional = presidente.provincias.nacional

    expect(presidente.provincias.recuento).toBe('provisorio')
    expect(presidente.provincias.basePorcentaje).toBe('votos-validos')
    expect(nacional).toMatchObject({
      mesas: 4,
      mesasEscrutadas: 3,
      electores: 900,
      votantes: 292,
      votosPositivos: 260,
      votosEnBlanco: 20,
      votosNulos: 10,
      votosComando: 2,
    })
    const frente = nacional.agrupaciones[0]
    expect(frente).toMatchObject({
      id: '0136',
      nombre: 'FRENTE DE TODOS',
      votos: 160,
    })
    expect(frente.porcentaje).toBe(57.14)
    expect(frente.listas.map(item => [item.numero, item.votos])).toEqual([
      ['A', 140],
      ['B', 20],
    ])
    expect(informe.mesasExtranjerasExcluidas).toBe(1)
    expect(informe.votosExtranjerosExcluidos).toBe(7)
    expect(informe.cargosOmitidos).toEqual({ INTENDENTE: 1 })
    for (const item of resultados) verificarResultados(item)
  })

  it('publishes governor votes under the provincial election', async () => {
    const { resultados } = await construir(filasFixture())
    const gobernador = resultados.find(item => item.cargo === 'gobernador')
    expect(gobernador.eleccionId).toBe('2019-buenos-aires-paso')
    expect(gobernador.provincias.nacional).toBeNull()
    expect(gobernador.provincias.resultados[0].votosPositivos).toBe(45)
  })

  it('uses positive votes as the base in general elections', async () => {
    const filas = filasFixture().map(item => ({
      ...item,
      eleccion_tipo: 'GENERAL',
    }))
    const { resultados } = await construir(filas, {
      ...ORIGEN,
      tipo: 'general',
    })
    const { provincias } = resultados.find(item => item.cargo === 'presidente')
    expect(provincias.basePorcentaje).toBe('votos-positivos')
    expect(provincias.nacional.porcentajeEnBlanco).toBeNull()
    expect(provincias.nacional.agrupaciones[0].porcentaje).toBe(61.54)
  })

  it('honors estado_final when present', async () => {
    const texto = csv(
      [
        fila({ estado_final: 'ESCRUTADO', votos_cantidad: 0 }),
        fila({ mesa_id: 2, estado_final: 'NO ESCRUTADO' }),
      ],
      [...COLUMNAS, 'estado_final'],
    )
    const { cargos } = await parsearResultados(flujo(texto), ORIGEN)
    const area = cargos.get('presidente').get(2).get(61)
    expect(area).toMatchObject({ mesas: 2, mesasEscrutadas: 1, electores: 300 })
  })

  it('counts malformed rows instead of dropping them silently', async () => {
    const texto = [
      csv([
        fila({ votos_cantidad: 3 }),
        fila({ votos_cantidad: 'x' }),
        fila({ votos_tipo: 'OTRO' }),
        fila({ distrito_id: 99 }),
        fila({ mesa_electores: 10, votos_cantidad: 1 }),
        fila({ mesa_id: 9000, mesa_electores: '', votos_cantidad: 0 }),
      ]),
      '"2019","PASO"',
    ].join('\n')
    const { informe } = await parsearResultados(flujo(texto), ORIGEN)
    expect(informe.malformadas).toBe(5)
    expect(informe.motivos).toEqual({
      cantidad: 1,
      votos_tipo: 1,
      distrito: 1,
      mesa_inconsistente: 1,
      columnas: 1,
    })
    expect(informe.filasSinElectores).toBe(1)
  })

  it('rejects a file from another election or count', async () => {
    await expect(
      parsearResultados(
        flujo(csv([fila({ recuento_tipo: 'DEFINITIVO' })])),
        ORIGEN,
      ),
    ).rejects.toThrow(/Unexpected election metadata/)
  })

  it('keeps unmatched sections with a null department id', async () => {
    const { resultados } = await construir([
      fila({ votos_cantidad: 5 }),
      fila({ seccion_id: 999, seccion_nombre: 'Nueva', votos_cantidad: 4 }),
    ])
    const [presidente] = resultados
    expect(presidente.sinMapeo).toEqual([
      { cargo: 'presidente', distrito: 2, seccion: 999, nombre: 'Nueva' },
    ])
    const sinId = presidente.departamentos.resultados.find(
      item => !item.departamentoId,
    )
    expect(sinId).toMatchObject({
      departamentoNombre: 'Nueva',
      votosPositivos: 4,
    })
    verificarResultados(presidente)
  })

  it('keeps the same envelope when there are no results yet', async () => {
    const { resultados } = await construir(filasFixture())
    const vacios = resultadosVacios({
      eleccionId: '2027-nacional-general',
      cargo: 'presidente',
      tipo: 'general',
    })
    expect(Object.keys(vacios.provincias)).toEqual(
      Object.keys(resultados[0].provincias),
    )
    expect(Object.keys(vacios.departamentos)).toEqual(
      Object.keys(resultados[0].departamentos),
    )
    expect(vacios.provincias.resultados).toEqual([])
  })

  it('streams a ZIP and attaches known colors', async () => {
    const directorio = fs.mkdtempSync(
      path.join(os.tmpdir(), 'elecciones-test-'),
    )
    try {
      fs.writeFileSync(
        path.join(directorio, ORIGEN.archivo),
        zip({
          '__MACOSX/._ResultadosElectorales.csv': 'x',
          '2019/ResultadosElectorales.csv': csv(filasFixture()),
          '2019/colores_2019.csv':
            'año,distrito_id,Distrito,idAgrupacion,Agrupacion,color\n2019,2,BA,136,FRENTE DE TODOS,#00A9E8\n',
          '2019/Ambitos_PASO_2019.csv':
            'año,distrito_id,seccion_id,seccion_nombre\n2019,02,061,La Matanza\n',
        }),
      )
      const extraido = await extraerDine(ORIGEN, { directorio })
      expect(extraido.ambitos.get('2|61')).toBe('La Matanza')
      const [presidente] = construirResultados(ORIGEN, extraido, {
        departamentosGeo,
        actualizado: '2026-12-29',
      })
      const ba = presidente.provincias.resultados.find(
        item => item.provinciaId === '06',
      )
      expect(ba.agrupaciones.find(item => item.id === '0136').color).toBe(
        '#00a9e8',
      )
      expect(ba.agrupaciones.find(item => item.id === '0135').color).toBeNull()
    } finally {
      fs.rmSync(directorio, { recursive: true, force: true })
    }
  })
})
