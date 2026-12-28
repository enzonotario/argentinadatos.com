import {
  MESES_CGI,
  PAGINA_CGI,
  PATRON_CGI,
  URL_BASE_CGI,
} from '@/actividad/generacion-ingreso/catalogo.js'
import { extraerCuadro } from '@/eph/extraccion/extraerCuadrosEph.js'

export async function extraerLibroCgi({
  fetchImpl = fetch,
  ahora = new Date(),
  cacheDir = 'tmp/generacion-ingreso',
} = {}) {
  return extraerCuadro({
    pagina: PAGINA_CGI,
    patron: PATRON_CGI,
    prefijo: 'serie_cgi',
    urlBase: URL_BASE_CGI,
    meses: MESES_CGI,
    fetchImpl,
    ahora,
    cacheDir,
  })
}
