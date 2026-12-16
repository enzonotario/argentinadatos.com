import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/log.js', () => ({
  logGrupo: () => ({ info: () => {}, error: () => {} }),
  logMensaje: () => {},
  logError: () => {},
}))

vi.mock('@/utils/rutas.js', () => ({
  leerRuta: vi.fn(),
}))

vi.mock('@/shared/extraction/firecrawl/scrapeWithFirecrawl.js', () => ({
  scrapeWithFirecrawl: vi.fn(),
}))

const { leerRuta } = await import('@/utils/rutas.js')
const { scrapeWithFirecrawl } =
  await import('@/shared/extraction/firecrawl/scrapeWithFirecrawl.js')
const { reiniciarTokenDocta, construirQueryDocta } =
  await import('@/shared/extraction/docta/doctaClient.js')
const { extraerLetras, vencimientoDesdeTicker } =
  await import('@/finanzas/letras/extraccion/extraerLetras.js')

const INSTRUMENTOS = {
  data: [
    { ticker: 'T30A7', sub_asset_class: 'FIXED_RATE', isin: 'AR0224546884' },
    { ticker: 'S16F7', sub_asset_class: 'FIXED_RATE', isin: null },
    { ticker: 'S16L7', sub_asset_class: 'FIXED_RATE', isin: null },
    { ticker: 'TTD26', sub_asset_class: 'FIXED_RATE', isin: 'AR0021930364' },
    { ticker: 'TY30P', sub_asset_class: 'FIXED_RATE', isin: 'AR0193433734' },
  ],
  pagination: { has_next: false, next_cursor: null },
}

const COMPARE = {
  rows: [
    {
      ticker: 'T30A7',
      no_data: false,
      tir: 0.3096362679823135,
      tna: 0.28366484602580144,
      tna_30_360: 0.27280415179183226,
      tem: 0.022733679315986022,
      duration: 0.3726027397260274,
      dtm: 135,
    },
    {
      ticker: 'S16F7',
      no_data: false,
      tir: 0.2836066335628286,
      tna: 0.26,
      tna_30_360: 0.25,
      tem: 0.021,
      duration: 0.17260273972602744,
      dtm: 62,
    },
    {
      ticker: 'S16L7',
      no_data: false,
      tir: 0.3268392058610864,
      tna: 0.3,
      tna_30_360: 0.29,
      tem: 0.024,
      duration: 0.58,
      dtm: 212,
    },
    {
      ticker: 'TTD26',
      no_data: false,
      tir: 0.8168798664752466,
      tna: 0.5976,
      tna_30_360: 0.59,
      tem: 0.05,
      duration: 0.0054,
      dtm: 1,
    },
    { ticker: 'TY30P', no_data: true },
  ],
  errors: [],
}

const NOTES = [
  { symbol: 'S16F7', c: 101.28, pct_change: 0.09, v: 1 },
  { symbol: 'S16L7', c: 99.5, pct_change: -0.12, v: 1 },
]

const BONDS = [
  { symbol: 'T30A7', c: 142.4, pct_change: 0.14, v: 1 },
  { symbol: 'TY30P', c: 101.15, pct_change: 0.45, v: 1 },
  // TTD26 intentionally missing (no Data912 price) → skipped.
]

const PREVIO = {
  fechaActualizacion: '2026-12-15T16:20:11.710Z',
  letras: [
    {
      ticker: 'T30A7',
      fechaVencimiento: '2027-04-30',
      isin: 'AR0224546884',
      monedaCupon: 'ARS',
    },
    {
      ticker: 'S16F7',
      fechaVencimiento: '2027-02-16',
      isin: null,
      monedaCupon: 'ARS',
    },
  ],
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function crearFetchMock({ cashflow, data912Falla = false } = {}) {
  return vi.fn(async (url, opciones = {}) => {
    const u = String(url)

    if (u.endsWith('/api/v1/auth/token')) {
      expect(opciones.method).toBe('POST')
      return jsonResponse({
        access_token: 'tok-123',
        token_type: 'bearer',
        expires_in: 86400,
      })
    }

    if (u.includes('/api/v1/bonds/instruments')) {
      expect(opciones.headers.Authorization).toBe('Bearer tok-123')
      return jsonResponse(INSTRUMENTOS)
    }

    if (u.includes('/api/v1/bonds/compare')) {
      return jsonResponse(COMPARE)
    }

    if (u.includes('/cashflow')) {
      return cashflow ? cashflow(u) : jsonResponse({}, 500)
    }

    if (u.startsWith('https://data912.com/live/arg_notes')) {
      return data912Falla ? jsonResponse({}, 503) : jsonResponse(NOTES)
    }

    if (u.startsWith('https://data912.com/live/arg_bonds')) {
      return jsonResponse(BONDS)
    }

    throw new Error(`Unexpected fetch: ${u}`)
  })
}

function urlsLlamadas(fetchMock) {
  return fetchMock.mock.calls.map(([url]) => String(url))
}

describe('extraerLetras (Docta API + Data912, mocked)', () => {
  beforeEach(() => {
    reiniciarTokenDocta()
    vi.stubEnv('VITE_DOCTA_CLIENT_ID', 'client-id')
    vi.stubEnv('VITE_DOCTA_CLIENT_SECRET', 'client-secret')
    leerRuta.mockReturnValue(PREVIO)
    scrapeWithFirecrawl.mockReset()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('joins Docta rates with Data912 prices and carries over metadata', async () => {
    const fetchMock = crearFetchMock({
      cashflow: () =>
        jsonResponse({
          ticker: 'S16L7',
          data: [
            { payment_date: '2027-07-16' },
            { payment_date: '2027-01-16' },
          ],
          metadata: {},
        }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const payload = await extraerLetras()

    expect(payload.errorExtraccion).toBeUndefined()
    expect(payload.fechaActualizacion).toMatch(/Z$/)
    expect(payload.letras.map(l => l.ticker)).toEqual([
      'S16F7',
      'T30A7',
      'S16L7',
    ])

    const t30a7 = payload.letras.find(l => l.ticker === 'T30A7')
    expect(t30a7).toEqual({
      ticker: 'T30A7',
      precioArs: 142.4,
      tnaPorcentaje: 28.37,
      teaPorcentaje: 30.96,
      temPorcentaje: 2.27,
      fechaVencimiento: '2027-04-30',
      variacionPorcentaje: 0.14,
      diasAlVencimiento: 135,
      tna360Porcentaje: 27.28,
      duracionAnios: 0.3726,
      monedaCupon: 'ARS',
      isin: 'AR0224546884',
    })

    const s16l7 = payload.letras.find(l => l.ticker === 'S16L7')
    expect(s16l7.fechaVencimiento).toBe('2027-07-16')
    expect(s16l7.monedaCupon).toBeUndefined()
    expect(s16l7.isin).toBeUndefined()

    for (const fila of payload.letras) {
      expect(fila.paridadPorcentaje).toBeUndefined()
      expect(fila.volumen).toBeUndefined()
    }

    const urls = urlsLlamadas(fetchMock)
    const docta = urls.filter(u => u.includes('doctacapital'))
    // token + instruments + compare + 1 cashflow (only the unknown ticker
    // that also has a price; TTD26 has no price so no cashflow is spent).
    expect(docta).toHaveLength(4)
    expect(docta.filter(u => u.includes('/cashflow'))).toEqual([
      'https://api.doctacapital.com.ar/api/v1/bonds/analytics/S16L7/cashflow',
    ])

    const compareUrl = docta.find(u => u.includes('/compare'))
    expect(compareUrl).toContain('tickers=T30A7&tickers=S16F7')
    expect(scrapeWithFirecrawl).not.toHaveBeenCalled()
  })

  it('falls back to ticker parsing when cashflow fails', async () => {
    vi.stubGlobal('fetch', crearFetchMock())

    const payload = await extraerLetras()

    const s16l7 = payload.letras.find(l => l.ticker === 'S16L7')
    expect(s16l7.fechaVencimiento).toBe('2027-07-16')
  })

  it('falls back to Firecrawl when Data912 fails', async () => {
    vi.stubGlobal('fetch', crearFetchMock({ data912Falla: true }))
    scrapeWithFirecrawl.mockResolvedValue({
      letras: [
        {
          ticker: 'S16F7',
          precioArs: 101.2,
          tnaPorcentaje: 26,
          teaPorcentaje: 28.3,
          temPorcentaje: 2.1,
          vencimientoDma: '16/02/2027',
        },
      ],
    })

    const payload = await extraerLetras()

    expect(scrapeWithFirecrawl).toHaveBeenCalledTimes(1)
    expect(payload.letras).toEqual([
      {
        ticker: 'S16F7',
        precioArs: 101.2,
        tnaPorcentaje: 26,
        teaPorcentaje: 28.3,
        temPorcentaje: 2.1,
        fechaVencimiento: '2027-02-16',
      },
    ])
  })

  it('falls back to Firecrawl without calling Docta when credentials are missing', async () => {
    vi.stubEnv('VITE_DOCTA_CLIENT_ID', '')
    const fetchMock = crearFetchMock()
    vi.stubGlobal('fetch', fetchMock)
    scrapeWithFirecrawl.mockResolvedValue({ letras: [] })

    const payload = await extraerLetras()

    expect(fetchMock).not.toHaveBeenCalled()
    expect(scrapeWithFirecrawl).toHaveBeenCalledTimes(1)
    expect(payload.letras).toEqual([])
    expect(payload.errorExtraccion).toMatch(/Firecrawl/)
  })

  it('falls back to Firecrawl when the Docta token request fails', async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({ detail: 'invalid_client' }, 401),
    )
    vi.stubGlobal('fetch', fetchMock)
    scrapeWithFirecrawl.mockRejectedValue(new Error('firecrawl down'))

    const payload = await extraerLetras()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(scrapeWithFirecrawl).toHaveBeenCalledTimes(1)
    expect(payload.letras).toEqual([])
    expect(payload.errorExtraccion).toBe('firecrawl down')
  })
})

describe('vencimientoDesdeTicker', () => {
  it('parses LECAP/BONCAP tickers', () => {
    expect(vencimientoDesdeTicker('S16F7')).toBe('2027-02-16')
    expect(vencimientoDesdeTicker('T30A7')).toBe('2027-04-30')
    expect(vencimientoDesdeTicker('T15E7')).toBe('2027-01-15')
    expect(vencimientoDesdeTicker('S31G7')).toBe('2027-08-31')
  })

  it('returns null for non-conventional or invalid tickers', () => {
    expect(vencimientoDesdeTicker('TY30P')).toBeNull()
    expect(vencimientoDesdeTicker('TTD26')).toBeNull()
    expect(vencimientoDesdeTicker('S31F7')).toBeNull()
  })
})

describe('construirQueryDocta', () => {
  it('repeats array params and skips nullish values', () => {
    expect(
      construirQueryDocta({ tickers: ['A', 'B'], cursor: null, limit: 50 }),
    ).toBe('?tickers=A&tickers=B&limit=50')
  })
})
