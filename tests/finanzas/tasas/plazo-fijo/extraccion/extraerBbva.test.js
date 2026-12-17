import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import pdf from 'pdf-parse/lib/pdf-parse.js'
import {
  calcularTeaDesdeTna,
  porcentajeADecimal,
} from '@/finanzas/compartido/utils/tasas.js'
import { incorporarBbvaYTuPlazoFijo } from '@/finanzas/tasas/plazo-fijo/extraccion/extraerPlazoFijo.js'
import { entidadUsaExtraccionPropiaPlazoFijo } from '@/finanzas/tasas/plazo-fijo/extraccion/extraerTuPlazoFijo.js'
import {
  fetchFileWithScrapiar,
  fetchHtmlWithScrapiar,
} from '@/shared/extraction/scrapiar.js'
import {
  LOGO_BBVA,
  URL_BBVA_PLAZO_FIJO,
  URL_BBVA_PLAZO_FIJO_PDF,
  enriquecerPlazoFijoConBbva,
  extraerBbvaPlazoFijo,
  extraerBbvaPlazoFijoUsd,
  extraerBbvaUvaPrecancelable,
  parsearBbvaPlazoFijoArs,
  parsearBbvaPlazoFijoUsd,
  parsearBbvaUvaPrecancelable,
  reiniciarCacheBbvaPlazoFijo,
  resolverUrlPdfBbvaPlazoFijo,
} from '@/finanzas/tasas/plazo-fijo/extraccion/extraerBbva.js'

vi.mock('@/shared/extraction/scrapiar.js', () => ({
  fetchHtmlWithScrapiar: vi.fn(),
  fetchFileWithScrapiar: vi.fn(),
}))

vi.mock('pdf-parse/lib/pdf-parse.js', () => ({
  default: vi.fn(),
}))

const fixturesDir = join(dirname(fileURLToPath(import.meta.url)), 'fixtures')

const textoPizarra = readFileSync(
  join(fixturesDir, 'bbva-plazo-fijo-2026-12-11.txt'),
  'utf8',
)

const PLAZOS = [30, 60, 90, 120, 150, 180, 270, 360]

const FILAS_ARS = [
  {
    min: null,
    max: 2_999_999,
    porcentajes: [17, 19.75, 19.25, 21, 24, 26, 27.75, 29.75],
  },
  {
    min: 3_000_000,
    max: 9_999_999,
    porcentajes: [17, 19.75, 19.5, 21.25, 24.25, 26, 27.75, 29.75],
  },
  {
    min: 10_000_000,
    max: 29_999_999,
    porcentajes: [18, 20, 19.5, 21.25, 24.25, 26.25, 28, 30],
  },
  {
    min: 30_000_000,
    max: null,
    porcentajes: [19, 20, 19.5, 21.25, 24.25, 26.25, 28, 30],
  },
]

const FILAS_USD = [
  {
    min: null,
    max: 19_999,
    porcentajes: [1, 1.25, 1.3, 1.45, 1.45, 1.6, 1.85, 2.5],
  },
  {
    min: 20_000,
    max: 49_999,
    porcentajes: [1, 1.25, 1.3, 1.45, 1.45, 1.6, 1.85, 2.5],
  },
  {
    min: 50_000,
    max: 99_999,
    porcentajes: [1, 1.25, 1.4, 1.55, 1.55, 1.7, 1.95, 2.5],
  },
  {
    min: 100_000,
    max: null,
    porcentajes: [1.2, 1.45, 1.4, 1.55, 1.55, 1.7, 1.95, 2.5],
  },
]

function tasasEsperadas(filas, { conTea = false } = {}) {
  const tasas = []

  for (const plazo of PLAZOS) {
    for (const fila of filas) {
      const tna = porcentajeADecimal(fila.porcentajes[PLAZOS.indexOf(plazo)])
      tasas.push({
        montoMinimo: fila.min,
        montoMaximo: fila.max,
        plazoMinDias: plazo,
        plazoMaxDias: plazo,
        tna,
        ...(conTea
          ? { tea: calcularTeaDesdeTna(tna), etiqueta: 'Canales electrónicos' }
          : {}),
      })
    }
  }

  return tasas
}

const registroTuPlazoFijo = {
  entidad: 'BBVA',
  logo: 'https://www.tuplazofijo.com.ar/img/bancos/bbva-round-65x65.png',
  enlace: 'https://www.tuplazofijo.com.ar/plazos-fijos/bancos/bbva/',
  tasas: [
    {
      montoMinimo: null,
      montoMaximo: null,
      plazoMinDias: 30,
      plazoMaxDias: 30,
      tna: 0.2,
    },
    {
      montoMinimo: null,
      montoMaximo: null,
      plazoMinDias: 60,
      plazoMaxDias: 60,
      tna: 0.21,
    },
    {
      montoMinimo: null,
      montoMaximo: null,
      plazoMinDias: 90,
      plazoMaxDias: 90,
      tna: 0.22,
    },
    {
      montoMinimo: null,
      montoMaximo: null,
      plazoMinDias: 365,
      plazoMaxDias: 365,
      tna: 0.23,
    },
  ],
}

const itemBcra = {
  entidad: 'BANCO BBVA ARGENTINA S.A.',
  logo: LOGO_BBVA,
  tnaClientes: 0.99,
  tnaNoClientes: 0.5,
  enlace: 'https://www.bbva.com.ar/desde-bcra',
}

function esperarCadaTasa(reales, esperadas) {
  expect(reales).toHaveLength(esperadas.length)
  esperadas.forEach((esperada, indice) => {
    expect(reales[indice]).toEqual(esperada)
  })
}

function esperarClasicos(texto) {
  const ars = parsearBbvaPlazoFijoArs(texto)
  const usd = parsearBbvaPlazoFijoUsd(texto, URL_BBVA_PLAZO_FIJO_PDF)
  const uva = parsearBbvaUvaPrecancelable(texto, URL_BBVA_PLAZO_FIJO_PDF)

  esperarCadaTasa(ars.tasas, tasasEsperadas(FILAS_ARS))
  expect(ars.tnaClientes).toBe(0.17)
  expect(ars.condicionesCorto).toBe('Sucursales / Canales electrónicos')
  expect(ars.condiciones).toContain('Sucursales / Canales electrónicos')
  expect(ars.tasas.every(tasa => tasa.plazoMinDias === tasa.plazoMaxDias)).toBe(
    true,
  )
  expect(
    ars.tasas.some(
      tasa => tasa.plazoMinDias === 360 && tasa.plazoMaxDias === 360,
    ),
  ).toBe(true)
  expect(ars.tasas.some(tasa => tasa.tna === 0.01)).toBe(false)
  expect(String(ars.tasas.find(tasa => tasa.tna === 0.1975).tna)).toBe('0.1975')

  esperarCadaTasa(usd.tasas, tasasEsperadas(FILAS_USD, { conTea: true }))
  expect(ars.tasas.length + usd.tasas.length).toBe(64)
  expect(usd).toMatchObject({
    entidad: 'BANCO BBVA ARGENTINA S.A.',
    nombreComercial: 'BBVA',
    logo: LOGO_BBVA,
    moneda: 'USD',
    canal: 'Canales electrónicos',
    enlace: URL_BBVA_PLAZO_FIJO_PDF,
    condicionesCorto: 'Canales electrónicos',
    tna: 0.01,
    tea: calcularTeaDesdeTna(0.01),
  })
  expect(usd.tasas.some(tasa => tasa.tna === 0.17)).toBe(false)

  expect(uva).toEqual([
    {
      id: 'bbva',
      entidad: 'BANCO BBVA ARGENTINA S.A.',
      logo: LOGO_BBVA,
      enlace: URL_BBVA_PLAZO_FIJO_PDF,
      canal: 'Sucursales y canales electrónicos',
      moneda: 'ARS',
      plazoMinDias: 180,
      plazoMaxDias: 180,
      plazoPrecancelacionDias: null,
      avisoPrecancelacionDias: null,
      montoMinimo: null,
      montoMaximo: null,
      modalidad: null,
      tna: 0.025,
      tea: calcularTeaDesdeTna(0.025),
      tnaPrecancelacion: 0.1,
      teaPrecancelacion: calcularTeaDesdeTna(0.1),
    },
    {
      id: 'bbva-270',
      entidad: 'BANCO BBVA ARGENTINA S.A.',
      logo: LOGO_BBVA,
      enlace: URL_BBVA_PLAZO_FIJO_PDF,
      canal: 'Sucursales y canales electrónicos',
      moneda: 'ARS',
      plazoMinDias: 270,
      plazoMaxDias: 365,
      plazoPrecancelacionDias: null,
      avisoPrecancelacionDias: null,
      montoMinimo: null,
      montoMaximo: null,
      modalidad: null,
      tna: 0.03,
      tea: calcularTeaDesdeTna(0.03),
      tnaPrecancelacion: 0.1,
      teaPrecancelacion: calcularTeaDesdeTna(0.1),
    },
  ])
}

describe('parsear pizarra BBVA', () => {
  it('lee las 64 tasas, los tramos y los dos UVA precancelables', () => {
    esperarClasicos(textoPizarra)
  })

  it('no publica la tabla UVA de la derecha', () => {
    const roto = textoPizarra
      .replace('180270-365180270-365', '180270-365150200-400')
      .replace('TNA2,50%3,00%2,50%3,00%', 'TNA2,50%3,00%9,99%8,88%')

    expect(roto).toContain('180270-365150200-400')
    expect(roto).toContain('9,99%8,88%')
    expect(roto).not.toContain('2,50%3,00%2,50%3,00%')

    const uva = parsearBbvaUvaPrecancelable(roto, URL_BBVA_PLAZO_FIJO_PDF)
    expect(uva.map(item => [item.plazoMinDias, item.plazoMaxDias, item.tna])).toEqual([
      [180, 180, 0.025],
      [270, 365, 0.03],
    ])
    expect(uva.some(item => item.tna === 0.0999 || item.tna === 0.0888)).toBe(
      false,
    )
    expect(
      uva.some(
        item =>
          item.plazoMinDias === 150 ||
          item.plazoMaxDias === 400 ||
          item.plazoMinDias === 200,
      ),
    ).toBe(false)
    expect(parsearBbvaPlazoFijoArs(roto).tasas).toHaveLength(32)
    expect(parsearBbvaPlazoFijoUsd(roto).tasas).toHaveLength(32)
  })

  it('rechaza la sección ARS si falta una tasa y deja USD y UVA', () => {
    const roto = textoPizarra.replace(
      'hasta $2.999.99917,0019,7519,2521,0024,0026,0027,7529,75',
      'hasta $2.999.99917,0019,7519,2521,0024,0026,0027,75',
    )

    expect(roto).toContain('hasta $2.999.99917,0019,7519,2521,0024,0026,0027,75')
    expect(roto).not.toContain(
      'hasta $2.999.99917,0019,7519,2521,0024,0026,0027,7529,75',
    )
    expect(parsearBbvaPlazoFijoArs(roto)).toBeNull()
    expect(parsearBbvaPlazoFijoUsd(roto).tasas).toHaveLength(32)
    expect(parsearBbvaUvaPrecancelable(roto)).toHaveLength(2)
  })

  it('rechaza la sección USD si sobra una tasa y deja ARS y UVA', () => {
    const roto = textoPizarra.replace(
      '100.0001,201,451,401,551,551,701,952,50',
      '100.0001,201,451,401,551,551,701,952,503,00',
    )

    expect(roto).toContain('100.0001,201,451,401,551,551,701,952,503,00')
    expect(parsearBbvaPlazoFijoUsd(roto)).toBeNull()
    expect(parsearBbvaPlazoFijoArs(roto).tasas).toHaveLength(32)
    expect(parsearBbvaUvaPrecancelable(roto)).toHaveLength(2)
  })

  it('rechaza UVA si sobra una TNA y deja ARS y USD', () => {
    const roto = textoPizarra.replace(
      'TNA2,50%3,00%2,50%3,00%',
      'TNA2,50%3,00%2,50%3,00%4,00%',
    )

    expect(roto).toContain('TNA2,50%3,00%2,50%3,00%4,00%')
    expect(parsearBbvaUvaPrecancelable(roto)).toEqual([])
    expect(parsearBbvaPlazoFijoArs(roto).tasas).toHaveLength(32)
    expect(parsearBbvaPlazoFijoUsd(roto).tasas).toHaveLength(32)
  })

  it('rechaza la sección ARS si los plazos no crecen y deja el resto', () => {
    const roto = textoPizarra.replace(
      'Plazo (días)306090120150180270360',
      'Plazo (días)306090120150360180270',
    )

    expect(roto).toContain('Plazo (días)306090120150360180270')
    expect(roto).toContain('Plazo (días)306090120150180270360')
    expect(parsearBbvaPlazoFijoArs(roto)).toBeNull()
    expect(parsearBbvaPlazoFijoUsd(roto).tasas).toHaveLength(32)
    expect(parsearBbvaUvaPrecancelable(roto)).toHaveLength(2)
  })

  it('no publica UVA precancelable si falta el título', () => {
    const roto = textoPizarra.replace('PRECANCELABLE', 'TRADICIONAL')

    expect(roto).not.toMatch(/PRECANCELABLE/)
    expect(parsearBbvaUvaPrecancelable(roto)).toEqual([])
    expect(parsearBbvaPlazoFijoArs(roto).tasas).toHaveLength(32)
    expect(parsearBbvaPlazoFijoUsd(roto).tasas).toHaveLength(32)
  })

  it('devuelve vacío si no hay texto', () => {
    expect(parsearBbvaPlazoFijoArs('')).toBeNull()
    expect(parsearBbvaPlazoFijoUsd(null)).toBeNull()
    expect(parsearBbvaUvaPrecancelable('')).toEqual([])
  })

  it('rechaza ARS si el último tramo es tope tras un piso', () => {
    const roto = textoPizarra.replace(
      'a partir de $30.000.00019,0020,0019,5021,2524,2526,2528,0030,00',
      'hasta $30.000.00019,0020,0019,5021,2524,2526,2528,0030,00',
    )

    expect(roto).toContain('hasta $30.000.00019,00')
    expect(parsearBbvaPlazoFijoArs(roto)).toBeNull()
    expect(parsearBbvaPlazoFijoUsd(roto).tasas).toHaveLength(32)
    expect(parsearBbvaUvaPrecancelable(roto)).toHaveLength(2)
  })

  it('rechaza USD si hay un monto duplicado y deja ARS y UVA', () => {
    const roto = textoPizarra.replace(
      'hasta USD 49.9991,001,251,301,451,451,601,852,50',
      'hasta USD 19.9991,001,251,301,451,451,601,852,50',
    )

    expect(roto).toContain(
      'hasta USD 19.9991,001,251,301,451,451,601,852,50\nTasa nominal anual (TNA) hasta USD 19.9991,001,251,301,451,451,601,852,50',
    )
    expect(parsearBbvaPlazoFijoUsd(roto)).toBeNull()
    expect(parsearBbvaPlazoFijoArs(roto).tasas).toHaveLength(32)
    expect(parsearBbvaUvaPrecancelable(roto)).toHaveLength(2)
  })

  it('rechaza ARS si hay hueco entre el último tope y el primer piso', () => {
    const roto = textoPizarra.replace(
      'a partir de $10.000.00018,0020,0019,5021,2524,2526,2528,0030,00',
      'a partir de $11.000.00018,0020,0019,5021,2524,2526,2528,0030,00',
    )

    expect(roto).toContain('a partir de $11.000.00018,00')
    expect(parsearBbvaPlazoFijoArs(roto)).toBeNull()
    expect(parsearBbvaPlazoFijoUsd(roto).tasas).toHaveLength(32)
    expect(parsearBbvaUvaPrecancelable(roto)).toHaveLength(2)
  })
})

describe('resolverUrlPdfBbvaPlazoFijo', () => {
  it('resuelve un href relativo que contiene pizarrapf', () => {
    const html =
      '<a href="/tablas/otra.pdf">Otra</a><a href="/tablas/pizarrapf.pdf">Tasas</a>'

    expect(resolverUrlPdfBbvaPlazoFijo(html)).toBe(URL_BBVA_PLAZO_FIJO_PDF)
  })

  it('conserva un href absoluto', () => {
    const html =
      '<a href="https://www.bbva.com.ar/tablas/pizarrapf.pdf?v=2">Tasas</a>'

    expect(resolverUrlPdfBbvaPlazoFijo(html)).toBe(
      'https://www.bbva.com.ar/tablas/pizarrapf.pdf?v=2',
    )
  })

  it('omite hrefs hostiles y sigue hasta uno válido de bbva.com.ar', () => {
    const html = [
      '<a href="https://evil.example/pizarrapf.pdf">mal</a>',
      '<a href="//cdn.evil/pizarrapf.pdf">rel</a>',
      '<a href="http://www.bbva.com.ar/tablas/pizarrapf.pdf">http</a>',
      '<a href="javascript:alert(1)//pizarrapf">js</a>',
      '<a href="https://user:pass@www.bbva.com.ar/tablas/pizarrapf.pdf">creds</a>',
      '<a href="https://bbva.com.ar.evil.com/pizarrapf.pdf">lookalike</a>',
      '<a href="https://evilbbva.com.ar/pizarrapf.pdf">lookalike2</a>',
      '<a href="https://www.bbva.com.ar/tablas/pizarrapf.pdf">ok</a>',
    ].join('')

    expect(resolverUrlPdfBbvaPlazoFijo(html)).toBe(URL_BBVA_PLAZO_FIJO_PDF)
  })

  it('devuelve null si solo hay hrefs hostiles', () => {
    const html = [
      '<a href="https://evil.example/pizarrapf.pdf">mal</a>',
      '<a href="//cdn.evil/pizarrapf.pdf">rel</a>',
      '<a href="http://www.bbva.com.ar/tablas/pizarrapf.pdf">http</a>',
      '<a href="javascript:alert(1)//pizarrapf">js</a>',
      '<a href="https://user:pass@www.bbva.com.ar/tablas/pizarrapf.pdf">creds</a>',
      '<a href="https://bbva.com.ar.evil.com/pizarrapf.pdf">lookalike</a>',
      '<a href="https://evilbbva.com.ar/pizarrapf.pdf">lookalike2</a>',
    ].join('')

    expect(resolverUrlPdfBbvaPlazoFijo(html)).toBeNull()
  })

  it('devuelve null si la landing no tiene el link', () => {
    expect(resolverUrlPdfBbvaPlazoFijo('<a href="/otra.pdf">x</a>')).toBeNull()
    expect(resolverUrlPdfBbvaPlazoFijo('')).toBeNull()
    expect(resolverUrlPdfBbvaPlazoFijo(null)).toBeNull()
  })
})

describe('BBVA y TuPlazoFijo', () => {
  const detalle = parsearBbvaPlazoFijoArs(textoPizarra)

  it('no trata a BBVA como extracción propia incondicional', () => {
    expect(
      entidadUsaExtraccionPropiaPlazoFijo('BANCO BBVA ARGENTINA S.A.'),
    ).toBe(false)
    expect(entidadUsaExtraccionPropiaPlazoFijo('BBVA')).toBe(false)
  })

  it('no mezcla TuPlazoFijo ni duplica la entidad si el PDF se parseó', () => {
    const resultado = incorporarBbvaYTuPlazoFijo(
      [itemBcra, { entidad: 'BANCO GALICIA', tnaClientes: 0.1 }],
      detalle,
      [registroTuPlazoFijo],
    )
    const bbva = resultado.filter(item => /BBVA/i.test(item.entidad))

    expect(bbva).toHaveLength(1)
    expect(bbva[0].tasas).toEqual(detalle.tasas)
    expect(bbva[0].tasas.some(tasa => tasa.plazoMinDias === 365)).toBe(false)
    expect(bbva[0].tnaClientes).toBe(0.17)
    expect(bbva[0].tnaNoClientes).toBe(0.5)
    expect(bbva[0].enlace).toBe(itemBcra.enlace)
    expect(bbva[0].condicionesCorto).toBe('Sucursales / Canales electrónicos')
  })

  it('sigue usando TuPlazoFijo si el extractor de BBVA no trajo tasas', () => {
    const resultado = incorporarBbvaYTuPlazoFijo([itemBcra], null, [
      registroTuPlazoFijo,
    ])
    const bbva = resultado.filter(item => /BBVA/i.test(item.entidad))

    expect(bbva).toHaveLength(1)
    expect(bbva[0].tnaClientes).toBe(0.99)
    expect(bbva[0].tasas.map(tasa => tasa.plazoMinDias)).toEqual([60, 90, 365])
    expect(bbva[0].enlace).toBe(itemBcra.enlace)
  })

  it('no agrega un BBVA de TuPlazoFijo si el PDF se parseó y el BCRA no lo trae', () => {
    const resultado = incorporarBbvaYTuPlazoFijo(
      [{ entidad: 'BANCO GALICIA', tnaClientes: 0.1 }],
      detalle,
      [registroTuPlazoFijo],
    )

    expect(resultado.some(item => /BBVA/i.test(item.entidad))).toBe(false)
  })

  it('agrega el BBVA de TuPlazoFijo si el PDF falló y el BCRA no lo trae', () => {
    const resultado = incorporarBbvaYTuPlazoFijo(
      [{ entidad: 'BANCO GALICIA', tnaClientes: 0.1 }],
      null,
      [registroTuPlazoFijo],
    )
    const bbva = resultado.filter(item => item.entidad === 'BBVA')

    expect(bbva).toHaveLength(1)
    expect(bbva[0].tasas.some(tasa => tasa.plazoMinDias === 30)).toBe(true)
  })

  it('no pisa el enlace del BCRA y usa la landing si falta', () => {
    const [conEnlace] = enriquecerPlazoFijoConBbva([itemBcra], detalle)
    const [sinEnlace] = enriquecerPlazoFijoConBbva(
      [{ ...itemBcra, enlace: null }],
      detalle,
    )

    expect(conEnlace.enlace).toBe(itemBcra.enlace)
    expect(sinEnlace.enlace).toBe(URL_BBVA_PLAZO_FIJO)
  })
})

describe('descarga de la pizarra BBVA', () => {
  const bufferPdf = Buffer.from('%PDF-1.4\n%fixture')

  beforeEach(() => {
    reiniciarCacheBbvaPlazoFijo()
    fetchHtmlWithScrapiar.mockReset()
    fetchFileWithScrapiar.mockReset()
    pdf.mockReset()
    fetchHtmlWithScrapiar.mockResolvedValue(
      '<a href="/tablas/pizarrapf.pdf">Tasas</a>',
    )
    fetchFileWithScrapiar.mockResolvedValue({
      buffer: bufferPdf,
      contentType: 'application/pdf',
    })
    pdf.mockResolvedValue({ text: textoPizarra })
  })

  it('baja la landing y el PDF una sola vez para ARS, USD y UVA', async () => {
    const [ars, usd, uva] = await Promise.all([
      extraerBbvaPlazoFijo(),
      extraerBbvaPlazoFijoUsd(),
      extraerBbvaUvaPrecancelable(),
    ])

    expect(ars.tasas).toHaveLength(32)
    expect(usd.tasas).toHaveLength(32)
    expect(uva).toHaveLength(2)
    expect(fetchHtmlWithScrapiar).toHaveBeenCalledTimes(1)
    expect(fetchHtmlWithScrapiar).toHaveBeenCalledWith(
      expect.anything(),
      URL_BBVA_PLAZO_FIJO,
      { effort: 'min' },
    )
    expect(fetchFileWithScrapiar).toHaveBeenCalledTimes(1)
    expect(fetchFileWithScrapiar).toHaveBeenCalledWith(
      expect.anything(),
      URL_BBVA_PLAZO_FIJO_PDF,
    )
    expect(pdf).toHaveBeenCalledTimes(1)
    expect(
      fetchHtmlWithScrapiar.mock.calls.some(call =>
        String(call[1]).includes('que-es-plazo-fijo-uva'),
      ),
    ).toBe(false)
  })

  it('vuelve a descargar después de reiniciar la caché', async () => {
    await extraerBbvaPlazoFijo()
    await extraerBbvaPlazoFijoUsd()
    expect(fetchFileWithScrapiar).toHaveBeenCalledTimes(1)

    reiniciarCacheBbvaPlazoFijo()
    await extraerBbvaPlazoFijo()
    expect(fetchFileWithScrapiar).toHaveBeenCalledTimes(2)
  })

  it('no cachea un fallo de scrapiar', async () => {
    fetchFileWithScrapiar.mockReset()
    fetchFileWithScrapiar.mockRejectedValueOnce(
      new Error('scrapiar request failed: 424 Failed Dependency. URL: x'),
    )
    fetchFileWithScrapiar.mockResolvedValueOnce({
      buffer: bufferPdf,
      contentType: 'application/pdf',
    })

    await expect(extraerBbvaPlazoFijo()).resolves.toBeNull()
    await expect(extraerBbvaPlazoFijo()).resolves.toMatchObject({
      tnaClientes: 0.17,
    })
    expect(fetchFileWithScrapiar).toHaveBeenCalledTimes(2)
  })

  it('usa el PDF de respaldo si la landing falla o no tiene el link', async () => {
    fetchHtmlWithScrapiar.mockRejectedValueOnce(new Error('403'))
    await extraerBbvaPlazoFijo()
    expect(fetchFileWithScrapiar).toHaveBeenCalledWith(
      expect.anything(),
      URL_BBVA_PLAZO_FIJO_PDF,
    )

    reiniciarCacheBbvaPlazoFijo()
    fetchFileWithScrapiar.mockClear()
    fetchHtmlWithScrapiar.mockResolvedValueOnce('<a href="/otra.pdf">x</a>')
    await extraerBbvaPlazoFijo()
    expect(fetchFileWithScrapiar).toHaveBeenCalledWith(
      expect.anything(),
      URL_BBVA_PLAZO_FIJO_PDF,
    )
  })

  it('usa el PDF constante si la landing solo trae hrefs hostiles', async () => {
    fetchHtmlWithScrapiar.mockResolvedValueOnce(
      [
        '<a href="https://evil.example/pizarrapf.pdf">mal</a>',
        '<a href="//cdn.evil/pizarrapf.pdf">rel</a>',
        '<a href="http://www.bbva.com.ar/tablas/pizarrapf.pdf">http</a>',
        '<a href="javascript:alert(1)//pizarrapf">js</a>',
        '<a href="https://user:pass@www.bbva.com.ar/tablas/pizarrapf.pdf">creds</a>',
        '<a href="https://bbva.com.ar.evil.com/pizarrapf.pdf">lookalike</a>',
        '<a href="https://evilbbva.com.ar/pizarrapf.pdf">lookalike2</a>',
      ].join(''),
    )

    await extraerBbvaPlazoFijo()
    expect(fetchFileWithScrapiar).toHaveBeenCalledWith(
      expect.anything(),
      URL_BBVA_PLAZO_FIJO_PDF,
    )
  })

  it('no parsea un archivo que no empieza con %PDF y UVA queda vacío', async () => {
    fetchFileWithScrapiar.mockResolvedValue({
      buffer: Buffer.from('<html>bloqueado</html>'),
      contentType: 'text/html',
    })

    await expect(extraerBbvaPlazoFijo()).resolves.toBeNull()
    await expect(extraerBbvaPlazoFijoUsd()).resolves.toBeNull()
    expect(pdf).not.toHaveBeenCalled()

    await expect(extraerBbvaUvaPrecancelable()).resolves.toEqual([])
    expect(
      fetchHtmlWithScrapiar.mock.calls.every(
        call => call[1] === URL_BBVA_PLAZO_FIJO,
      ),
    ).toBe(true)
    expect(
      fetchHtmlWithScrapiar.mock.calls.some(call =>
        String(call[1]).includes('que-es-plazo-fijo-uva'),
      ),
    ).toBe(false)
  })

  it('con PDF legible pero UVA malformado devuelve [] sin pedir HTML de artículo', async () => {
    const roto = textoPizarra.replace(
      'TNA2,50%3,00%2,50%3,00%',
      'TNA2,50%3,00%2,50%3,00%4,00%',
    )
    pdf.mockResolvedValue({ text: roto })

    const [ars, usd, uva] = await Promise.all([
      extraerBbvaPlazoFijo(),
      extraerBbvaPlazoFijoUsd(),
      extraerBbvaUvaPrecancelable(),
    ])

    expect(ars.tasas).toHaveLength(32)
    expect(usd.tasas).toHaveLength(32)
    expect(uva).toEqual([])
    expect(fetchHtmlWithScrapiar).toHaveBeenCalledTimes(1)
    expect(fetchHtmlWithScrapiar).toHaveBeenCalledWith(
      expect.anything(),
      URL_BBVA_PLAZO_FIJO,
      { effort: 'min' },
    )
    expect(
      fetchHtmlWithScrapiar.mock.calls.some(call =>
        String(call[1]).includes('que-es-plazo-fijo-uva'),
      ),
    ).toBe(false)
  })

  it('si falla la descarga del PDF, UVA queda vacío sin HTML de artículo', async () => {
    fetchFileWithScrapiar.mockRejectedValue(
      new Error('scrapiar request failed: 424 Failed Dependency. URL: x'),
    )

    await expect(extraerBbvaPlazoFijo()).resolves.toBeNull()
    await expect(extraerBbvaUvaPrecancelable()).resolves.toEqual([])
    expect(
      fetchHtmlWithScrapiar.mock.calls.some(call =>
        String(call[1]).includes('que-es-plazo-fijo-uva'),
      ),
    ).toBe(false)
  })
})
