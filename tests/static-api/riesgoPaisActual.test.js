import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest'
import {
  loadRiesgoPaisActual,
  parseFechaArgentina,
  parseNumeroArgentino,
  parseRiesgoPaisActual,
} from '../../apps/static-api/dynamic/loaders/riesgoPais.js'
import {
  findDynamicEndpoint,
  getDefaultDynamicEndpoints,
} from '../../apps/static-api/dynamic/registry.js'
import { clearCache, startStaticServer } from '../../apps/static-api/server.js'

const RUTA = '/v1/finanzas/indices/riesgo-pais/actual'

describe('parseNumeroArgentino', () => {
  it('interpreta enteros y decimales con coma', () => {
    expect(parseNumeroArgentino('906')).toBe(906)
    expect(parseNumeroArgentino('906,5')).toBe(906.5)
    expect(parseNumeroArgentino('7155,00')).toBe(7155)
    expect(parseNumeroArgentino('0,89%')).toBe(0.89)
  })

  it('tolera punto de miles si algún día aparece', () => {
    expect(parseNumeroArgentino('1.234,56')).toBe(1234.56)
  })

  it('interpreta el signo menos unicode que usa Ámbito', () => {
    expect(parseNumeroArgentino('−0,89%')).toBe(-0.89)
  })

  it('devuelve null para valores vacíos o inválidos', () => {
    expect(parseNumeroArgentino('')).toBeNull()
    expect(parseNumeroArgentino(undefined)).toBeNull()
    expect(parseNumeroArgentino('sin dato')).toBeNull()
  })
})

describe('parseFechaArgentina', () => {
  it('convierte dd-MM-yyyy a yyyy-MM-dd', () => {
    expect(parseFechaArgentina('09-12-2026')).toBe('2026-12-09')
    expect(parseFechaArgentina('01-01-2027')).toBe('2027-01-01')
  })

  it('devuelve null si el formato no coincide', () => {
    expect(parseFechaArgentina('2026-12-09')).toBeNull()
    expect(parseFechaArgentina('')).toBeNull()
  })
})

describe('parseRiesgoPaisActual', () => {
  it('normaliza la respuesta de Ámbito', () => {
    const consultadoEn = new Date('2026-12-09T16:20:40.000Z')

    expect(
      parseRiesgoPaisActual(
        {
          ultimo: '906',
          fecha: '09-12-2026',
          variacion: '0,89%',
          'class-variacion': 'up-red',
        },
        consultadoEn,
      ),
    ).toEqual({
      valor: 906,
      fecha: '2026-12-09',
      variacionPorcentual: 0.89,
      fechaActualizacion: '2026-12-09T16:20:40.000Z',
    })
  })

  it('lanza un error si la fuente no devuelve valor o fecha válidos', () => {
    expect(() => parseRiesgoPaisActual({ error: '404' })).toThrow(
      /Respuesta inesperada/,
    )
  })
})

describe('loadRiesgoPaisActual', () => {
  it('consulta el endpoint intradiario de Ámbito', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        ultimo: '906',
        fecha: '09-12-2026',
        variacion: '0,89%',
      }),
    }))

    const data = await loadRiesgoPaisActual({
      fetchImpl,
      now: () => new Date('2026-12-09T16:20:40.000Z'),
    })

    expect(fetchImpl).toHaveBeenCalledWith(
      'https://mercados.ambito.com/riesgopais/variacion-ultimo',
      expect.objectContaining({
        headers: expect.objectContaining({
          Accept: 'application/json',
          Referer: 'https://www.ambito.com/',
        }),
      }),
    )
    expect(data).toEqual({
      valor: 906,
      fecha: '2026-12-09',
      variacionPorcentual: 0.89,
      fechaActualizacion: '2026-12-09T16:20:40.000Z',
    })
  })

  it('reintenta si Ámbito bloquea la primera consulta', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 403 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ultimo: '906', fecha: '09-12-2026' }),
      })

    const data = await loadRiesgoPaisActual({
      fetchImpl,
      retryDelayMs: 0,
      now: () => new Date('2026-12-09T16:20:40.000Z'),
    })

    expect(fetchImpl).toHaveBeenCalledTimes(2)
    expect(data.valor).toBe(906)
  })

  it('lanza un error si Ámbito responde distinto de 200', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: false,
      status: 503,
      json: async () => ({}),
    }))

    await expect(
      loadRiesgoPaisActual({ fetchImpl, retryDelayMs: 0 }),
    ).rejects.toThrow(/Ámbito respondió 503/)
    expect(fetchImpl).toHaveBeenCalledTimes(2)
  })
})

describe('registro de endpoints dinámicos', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('encuentra la ruta con slash final y con index.json', () => {
    const endpoints = getDefaultDynamicEndpoints()

    for (const path of [RUTA, `${RUTA}/`, `${RUTA}/index.json`]) {
      const endpoint = findDynamicEndpoint(path, endpoints)
      expect(endpoint?.cacheKey).toBe('v1/finanzas/indices/riesgo-pais/actual')
    }
  })

  it('usa 60 s por defecto y permite override por env', () => {
    vi.stubEnv('RIESGO_PAIS_INTRADIARIO_TTL_MS', '')
    const porDefecto = findDynamicEndpoint(RUTA, getDefaultDynamicEndpoints())
    expect(porDefecto?.ttlMs).toBe(60_000)

    vi.stubEnv('RIESGO_PAIS_INTRADIARIO_TTL_MS', '120000')
    const override = findDynamicEndpoint(RUTA, getDefaultDynamicEndpoints())
    expect(override?.ttlMs).toBe(120_000)
  })
})

describe('server con riesgo país intradiario', () => {
  const port = 20000 + Math.floor(Math.random() * 1000)
  const dir = mkdtempSync(join(tmpdir(), 'ad-riesgo-pais-'))
  let server
  let loadCount = 0

  afterAll(() => {
    server?.close()
    rmSync(dir, { recursive: true, force: true })
    clearCache()
  })

  it('sirve la ruta y cachea según el TTL del endpoint', async () => {
    clearCache()
    server = startStaticServer(dir, port, {
      dynamicEndpoints: [
        {
          paths: [RUTA],
          cacheKey: 'test-riesgo-pais-actual',
          ttlMs: 60_000,
          load: async () => {
            loadCount += 1
            return {
              valor: 906,
              fecha: '2026-12-09',
              variacionPorcentual: 0.89,
              fechaActualizacion: '2026-12-09T16:20:40.000Z',
            }
          },
        },
      ],
    })
    await new Promise(resolve => setTimeout(resolve, 100))

    const first = await fetch(`http://127.0.0.1:${port}${RUTA}`)
    expect(first.status).toBe(200)
    expect(first.headers.get('x-cache')).toBe('MISS')
    expect(await first.json()).toMatchObject({ valor: 906 })

    const second = await fetch(`http://127.0.0.1:${port}${RUTA}/`)
    expect(second.status).toBe(200)
    expect(second.headers.get('x-cache')).toBe('HIT')
    expect(loadCount).toBe(1)
  })

  it('sirve el último valor bueno si la fuente falla después del TTL', async () => {
    const stalePort = port + 1
    let calls = 0
    const staleDir = mkdtempSync(join(tmpdir(), 'ad-riesgo-pais-stale-'))
    const staleServer = startStaticServer(staleDir, stalePort, {
      dynamicEndpoints: [
        {
          paths: ['/v1/finanzas/indices/riesgo-pais/actual-stale'],
          cacheKey: 'test-riesgo-pais-stale',
          ttlMs: 5,
          load: async () => {
            calls += 1
            if (calls === 1) {
              return { valor: 906, fecha: '2026-12-09' }
            }
            throw new Error('Ámbito respondió 403')
          },
        },
      ],
    })
    await new Promise(resolve => setTimeout(resolve, 100))

    try {
      const first = await fetch(
        `http://127.0.0.1:${stalePort}/v1/finanzas/indices/riesgo-pais/actual-stale`,
      )
      expect(first.status).toBe(200)
      expect(first.headers.get('x-cache')).toBe('MISS')

      await new Promise(resolve => setTimeout(resolve, 20))

      const second = await fetch(
        `http://127.0.0.1:${stalePort}/v1/finanzas/indices/riesgo-pais/actual-stale`,
      )
      expect(second.status).toBe(200)
      expect(second.headers.get('x-cache')).toBe('STALE')
      expect(await second.json()).toEqual({
        valor: 906,
        fecha: '2026-12-09',
      })
    } finally {
      staleServer.close()
      rmSync(staleDir, { recursive: true, force: true })
    }
  })
})
