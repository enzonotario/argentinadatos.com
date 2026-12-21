import {
  PAGINA_EOH,
  PAGINA_ETI,
  PATRON_EOH_PERNOCTACIONES,
  PATRON_EOH_ZIP,
  PATRON_ETI_EZEIZA_MENSUAL,
  PATRON_ETI_EMISIVO_PAIS,
  PATRON_ETI_EMISIVO_VIAS,
  PATRON_ETI_GASTOS_MENSUAL,
  PATRON_ETI_RECEPTIVO_PAIS,
  PATRON_ETI_RECEPTIVO_VIAS,
  PATRON_ETI_SALDO,
  PATRON_ETI_VIA_AEREA,
  URL_EOH_PERNOCTACIONES_FALLBACK,
  URL_ETI_EMISIVO_PAIS_FALLBACK,
  URL_ETI_EMISIVO_VIAS_FALLBACK,
  URL_ETI_RECEPTIVO_PAIS_FALLBACK,
  URL_ETI_RECEPTIVO_VIAS_FALLBACK,
  URL_ETI_SALDO_FALLBACK,
  URL_ETI_VIA_AEREA_FALLBACK,
} from '@/turismo/catalogo.js'

const USER_AGENT =
  'Mozilla/5.0 (compatible; ArgentinaDatos/1.0; +https://argentinadatos.com)'

function absoluta(href, base) {
  try {
    const indiceFtp = String(href).search(/(?:^|\/)ftp\//i)
    if (indiceFtp >= 0) {
      const ruta = String(href).slice(indiceFtp).replace(/^\//, '')
      return new URL(ruta, 'https://www.indec.gob.ar/').href
    }
    return new URL(href, base).href
  } catch {
    return null
  }
}

function extraerHrefs(html, patron, base) {
  const encontrados = []
  const regex = /href=["']([^"']+)["']/gi
  let match
  while ((match = regex.exec(html))) {
    if (!patron.test(match[1])) continue
    const url = absoluta(match[1], base)
    if (url && !encontrados.includes(url)) encontrados.push(url)
  }
  return encontrados
}

function extraerHref(html, patron, base) {
  return extraerHrefs(html, patron, base).at(-1) || null
}

function extraerMasReciente(html, patron, base) {
  const urls = extraerHrefs(html, patron, base)
  if (!urls.length) return null
  return urls
    .map(url => {
      const match = url.match(patron)
      const anio = match?.[1] ? Number(match[1]) : 0
      const anioFull = anio < 100 ? 2000 + anio : anio
      return { url, anio: anioFull }
    })
    .sort((a, b) => a.anio - b.anio)
    .at(-1)
}

async function descargarTexto(url, fetchImpl) {
  const respuesta = await fetchImpl(url, {
    headers: { 'User-Agent': USER_AGENT },
    redirect: 'follow',
  })
  if (!respuesta.ok) {
    throw new Error(`INDEC page ${respuesta.status} for ${url}`)
  }
  return respuesta.text()
}

function magiaValida(buffer) {
  if (buffer.length >= 4 && buffer[0] === 0x50 && buffer[1] === 0x4b)
    return true
  return (
    buffer.length >= 4 &&
    buffer[0] === 0xd0 &&
    buffer[1] === 0xcf &&
    buffer[2] === 0x11 &&
    buffer[3] === 0xe0
  )
}

async function descargarLibro(url, fetchImpl) {
  const respuesta = await fetchImpl(url, {
    headers: { 'User-Agent': USER_AGENT },
    redirect: 'follow',
  })
  if (!respuesta.ok) {
    throw new Error(`INDEC workbook ${respuesta.status} for ${url}`)
  }
  const tipo = String(respuesta.headers.get('content-type') || '')
  if (tipo.includes('text/html')) {
    throw new Error(`INDEC workbook returned HTML for ${url}`)
  }
  const buffer = Buffer.from(await respuesta.arrayBuffer())
  if (buffer.length < 1000) {
    throw new Error(`INDEC workbook is too small for ${url}`)
  }
  if (!magiaValida(buffer)) {
    throw new Error(`INDEC workbook has unexpected magic bytes for ${url}`)
  }
  return { url, buffer }
}

export async function descubrirUrlsTurismo({ fetchImpl = fetch } = {}) {
  const [htmlEoh, htmlEti] = await Promise.all([
    descargarTexto(PAGINA_EOH, fetchImpl),
    descargarTexto(PAGINA_ETI, fetchImpl),
  ])

  const zips = extraerHrefs(htmlEoh, PATRON_EOH_ZIP, PAGINA_EOH)
    .map(url => {
      const match = url.match(PATRON_EOH_ZIP)
      const corto = Number(match[1])
      return { url, anio: corto < 100 ? 2000 + corto : corto }
    })
    .sort((a, b) => a.anio - b.anio)

  if (!zips.length) {
    throw new Error('INDEC EOH page has no annual zip links')
  }

  const ezeiza = extraerMasReciente(
    htmlEti,
    PATRON_ETI_EZEIZA_MENSUAL,
    PAGINA_ETI,
  )
  const gastos = extraerMasReciente(
    htmlEti,
    PATRON_ETI_GASTOS_MENSUAL,
    PAGINA_ETI,
  )

  return {
    eohZips: zips,
    eohPernoctaciones:
      extraerHref(htmlEoh, PATRON_EOH_PERNOCTACIONES, PAGINA_EOH) ||
      URL_EOH_PERNOCTACIONES_FALLBACK,
    etiSaldo:
      extraerHref(htmlEti, PATRON_ETI_SALDO, PAGINA_ETI) ||
      URL_ETI_SALDO_FALLBACK,
    etiReceptivoVias:
      extraerHref(htmlEti, PATRON_ETI_RECEPTIVO_VIAS, PAGINA_ETI) ||
      URL_ETI_RECEPTIVO_VIAS_FALLBACK,
    etiEmisivoVias:
      extraerHref(htmlEti, PATRON_ETI_EMISIVO_VIAS, PAGINA_ETI) ||
      URL_ETI_EMISIVO_VIAS_FALLBACK,
    etiViaAerea:
      extraerHref(htmlEti, PATRON_ETI_VIA_AEREA, PAGINA_ETI) ||
      URL_ETI_VIA_AEREA_FALLBACK,
    etiEzeizaMensual: ezeiza?.url || null,
    etiGastosMensual: gastos?.url || null,
    etiReceptivoPais:
      extraerHref(htmlEti, PATRON_ETI_RECEPTIVO_PAIS, PAGINA_ETI) ||
      URL_ETI_RECEPTIVO_PAIS_FALLBACK,
    etiEmisivoPais:
      extraerHref(htmlEti, PATRON_ETI_EMISIVO_PAIS, PAGINA_ETI) ||
      URL_ETI_EMISIVO_PAIS_FALLBACK,
    paginaEoh: PAGINA_EOH,
    paginaEti: PAGINA_ETI,
  }
}

export async function extraerLibrosTurismo({ fetchImpl = fetch } = {}) {
  const urls = await descubrirUrlsTurismo({ fetchImpl })
  const [
    eohZips,
    etiSaldo,
    etiReceptivoVias,
    etiEmisivoVias,
    etiViaAerea,
    etiReceptivoPais,
    etiEmisivoPais,
    etiEzeizaMensual,
    etiGastosMensual,
  ] = await Promise.all([
    Promise.all(urls.eohZips.map(item => descargarLibro(item.url, fetchImpl))),
    descargarLibro(urls.etiSaldo, fetchImpl),
    descargarLibro(urls.etiReceptivoVias, fetchImpl),
    descargarLibro(urls.etiEmisivoVias, fetchImpl),
    descargarLibro(urls.etiViaAerea, fetchImpl),
    descargarLibro(urls.etiReceptivoPais, fetchImpl),
    descargarLibro(urls.etiEmisivoPais, fetchImpl),
    urls.etiEzeizaMensual
      ? descargarLibro(urls.etiEzeizaMensual, fetchImpl)
      : Promise.resolve(null),
    urls.etiGastosMensual
      ? descargarLibro(urls.etiGastosMensual, fetchImpl)
      : Promise.resolve(null),
  ])

  return {
    urls,
    eohZips: eohZips.map((libro, indice) => ({
      ...libro,
      anio: urls.eohZips[indice].anio,
    })),
    etiSaldo,
    etiReceptivoVias,
    etiEmisivoVias,
    etiViaAerea,
    etiReceptivoPais,
    etiEmisivoPais,
    etiEzeizaMensual,
    etiGastosMensual,
  }
}
