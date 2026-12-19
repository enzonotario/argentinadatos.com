export const URL_EJECUCIONES_APNF =
  'https://www.argentina.gob.ar/economia/sechacienda/coordinacion-fiscal-provincial/ejecucion-presupuestaria-provincial/ejecuciones'

const BASE_GOB_AR = 'https://www.argentina.gob.ar'

const TRIMESTRE_POR_TOKEN = {
  i: 1,
  ii: 2,
  iii: 3,
  iv: 4,
}

export function absolutizarUrlGobAr(href) {
  if (!href) return null
  if (href.startsWith('http://') || href.startsWith('https://')) return href
  return new URL(href, BASE_GOB_AR).toString()
}

export function descubrirPublicacionesApnf(html) {
  const publicaciones = {
    serieAnual: null,
    trimestrales: [],
  }

  const hrefs = [...String(html || '').matchAll(/href=["']([^"']+)["']/gi)].map(
    match => match[1],
  )

  for (const href of hrefs) {
    const url = absolutizarUrlGobAr(href)
    if (!url) continue

    const serie = url.match(/serie_aif-apnf-(\d{4})\.xlsx/i)
    if (serie) {
      publicaciones.serieAnual = {
        anio: Number.parseInt(serie[1], 10),
        url,
      }
      continue
    }

    const trimestral = url.match(
      /ejecuciones_presupuestarias_apnf_(\d{4}).*trim[._\s-]*?(iv|iii|ii|i)/i,
    )
    if (!trimestral) continue

    publicaciones.trimestrales.push({
      anio: Number.parseInt(trimestral[1], 10),
      trimestre: TRIMESTRE_POR_TOKEN[trimestral[2].toLowerCase()],
      url,
    })
  }

  publicaciones.trimestrales.sort(
    (a, b) => a.anio - b.anio || a.trimestre - b.trimestre,
  )

  return publicaciones
}

export function elegirPublicacionesParaEjecucion(publicaciones) {
  const porAnio = new Map()

  for (const item of publicaciones.trimestrales) {
    const actual = porAnio.get(item.anio)
    if (!actual || item.trimestre > actual.trimestre) {
      porAnio.set(item.anio, item)
    }
  }

  const trimestrales = [...porAnio.values()].sort((a, b) => a.anio - b.anio)
  const ultimoTrimestral = trimestrales[trimestrales.length - 1] || null
  const serieAnio = publicaciones.serieAnual?.anio ?? null

  const trimestralesNecesarios = trimestrales.filter(item => {
    if (!serieAnio)
      return item.trimestre === 4 || item.anio === ultimoTrimestral?.anio
    return item.anio > serieAnio
  })

  if (
    ultimoTrimestral &&
    (!serieAnio || ultimoTrimestral.anio > serieAnio) &&
    !trimestralesNecesarios.some(
      item =>
        item.anio === ultimoTrimestral.anio &&
        item.trimestre === ultimoTrimestral.trimestre,
    )
  ) {
    trimestralesNecesarios.push(ultimoTrimestral)
  }

  return {
    serieAnual: publicaciones.serieAnual,
    trimestrales: trimestralesNecesarios.sort(
      (a, b) => a.anio - b.anio || a.trimestre - b.trimestre,
    ),
  }
}
