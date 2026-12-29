const API = 'https://en.wikipedia.org/w/api.php'
const USER_AGENT =
  'Mozilla/5.0 (compatible; ArgentinaDatos/1.0; +https://argentinadatos.com)'

export function urlWikipedia(pagina) {
  return `${API}?action=parse&page=${encodeURIComponent(pagina)}&prop=wikitext|sections|revid&redirects=1&format=json`
}

export function permalinkWikipedia(titulo, revision) {
  const pagina = encodeURIComponent(titulo.replace(/ /g, '_'))
  return `https://en.wikipedia.org/w/index.php?title=${pagina}&oldid=${revision}`
}

export async function extraerWikipedia(pagina, { obtener = fetch } = {}) {
  const respuesta = await obtener(urlWikipedia(pagina), {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(60_000),
  })
  if (!respuesta.ok) {
    throw new Error(`Wikipedia answered ${respuesta.status} for ${pagina}`)
  }
  const { parse, error } = await respuesta.json()
  const wikitexto = parse?.wikitext?.['*']
  if (error || !wikitexto || !Number.isInteger(parse.revid)) {
    throw new Error(
      `Unexpected Wikipedia response for ${pagina}: ${error?.info ?? 'missing fields'}`,
    )
  }
  return {
    titulo: parse.title,
    revision: parse.revid,
    wikitexto,
    secciones: parse.sections ?? [],
  }
}
