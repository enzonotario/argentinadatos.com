export const TABLA_SIPM = 'sipm_precios_mayoristas'

export const ORDEN_SIPM =
  'operativo,indicador,clasificador,nivel,codigo_apertura,descripcion,periodo,anio,mes,tipo_de_indicador,tipo_de_indicador_descripcion,region,unidad_de_medida'

export const SELECT_SIPM =
  'indicador,clasificador,nivel,codigo_apertura,descripcion,periodo,anio,mes,tipo_de_indicador,valor'

export const TIPOS_SERIE_SIPM = ['Indice', 'v_m', 'v_ia']

export const TIPO_INDICE = 'Indice'
export const TIPO_MOM = 'v_m'
export const TIPO_YOY = 'v_ia'

export const PERIODO_BASE_SIPM = '2015-12'
export const ANIO_BASE_SIPM = 1993
export const CODIGO_GENERAL_SIPM = 'NG'
export const MESES_APERTURAS_RECIENTES = 25
export const ID_APERTURA_URL_SAFE = /^[a-z0-9-]+$/

export const PAGINA_SIPM = 'https://www.indec.gob.ar/Nivel4/Tema/3/5/32'
export const METODOLOGIA_SIPM_PDF =
  'https://www.indec.gob.ar/ftp/cuadros/economia/metodologia1_8_sipm.pdf'
export const API_SIPM = 'https://api.indec.gob.ar/v1/sipm_precios_mayoristas'

export const FUENTE_SIPM =
  'INDEC. Sistema de índices de precios mayoristas (SIPM), base 1993, diciembre 2015 = 100. Catálogo API-INDEC, tabla sipm_precios_mayoristas.'

export const METODOLOGIA_SIPM =
  'El SIPM cubre diciembre 2015 a la última publicación e incluye el IPIM (precios internos al por mayor), el IPIB (precios internos básicos al por mayor) y el IPP (precios básicos del productor). valor es el número índice con diciembre 2015 = 100. variacionMensual y variacionInteranual son las variaciones porcentuales publicadas por INDEC; si faltan, se calculan a partir del índice. El IPP no incluye productos importados. Algunas aperturas coinciden en nivel: la división 01 replica la categoría A, la 05 la B, la 40 la E, y el sector 3 replica el origen importado. Las clases 2101, 2102, 2109, 3311, 3312, 3591 y 3599 cuelgan de la división porque INDEC no publica el grupo intermedio. /v1/finanzas/indices/sipm/aperturas publica la serie completa; /recientes cubre los últimos 25 meses y /{aperturaId} la serie de una apertura para los tres índices. Un valor null indica que INDEC no publicó esa celda, por ejemplo las variaciones de diciembre 2015. Metodología INDEC n.º 8: https://www.indec.gob.ar/ftp/cuadros/economia/metodologia1_8_sipm.pdf'

export const INDICES_SIPM = [
  {
    id: 'ipim',
    fuente: 'IPIM',
    nombre: 'Índice de precios internos al por mayor',
    nombreCorto: 'IPIM',
  },
  {
    id: 'ipib',
    fuente: 'IPIB',
    nombre: 'Índice de precios internos básicos al por mayor',
    nombreCorto: 'IPIB',
  },
  {
    id: 'ipp',
    fuente: 'IPP',
    nombre: 'Índice de precios básicos del productor',
    nombreCorto: 'IPP',
  },
]

export const NIVEL_SIPM = {
  'Nivel general': 'general',
  Origen: 'origen',
  Sector: 'sector',
  'Categoría de Tabulación': 'categoria',
  División: 'division',
  Grupo: 'grupo',
  Clase: 'clase',
}

export const INDICE_POR_FUENTE = new Map(
  INDICES_SIPM.map(item => [item.fuente, item]),
)

export function idAperturaSipm(nivel, codigo) {
  const codigoLimpio = String(codigo || '').trim()
  const nivelSlug = NIVEL_SIPM[nivel]
  if (!nivelSlug || !codigoLimpio) return null
  if (nivelSlug === 'general') return 'nivel-general'
  return `${nivelSlug}-${codigoLimpio.toLowerCase()}`
}

export function parentAperturaSipm(nivel, codigo, gruposPresentes = new Set()) {
  const id = idAperturaSipm(nivel, codigo)
  if (!id || id === 'nivel-general') return null
  const codigoLimpio = String(codigo || '').trim()
  if (nivel === 'Origen') return 'nivel-general'
  if (nivel === 'Sector') {
    return codigoLimpio === '3' ? 'origen-i' : 'origen-n'
  }
  if (nivel === 'Categoría de Tabulación') {
    return ['A', 'B', 'C'].includes(codigoLimpio) ? 'sector-1' : 'sector-2'
  }
  if (nivel === 'División') {
    if (codigoLimpio === '01') return 'categoria-a'
    if (codigoLimpio === '05') return 'categoria-b'
    if (codigoLimpio === '11' || codigoLimpio === '14') return 'categoria-c'
    if (codigoLimpio === '40') return 'categoria-e'
    return 'categoria-d'
  }
  if (nivel === 'Grupo') return `division-${codigoLimpio.slice(0, 2)}`
  if (nivel === 'Clase') {
    const grupo = codigoLimpio.slice(0, 3)
    if (gruposPresentes.has(grupo)) return `grupo-${grupo}`
    return `division-${codigoLimpio.slice(0, 2)}`
  }
  return 'nivel-general'
}

export function nombreCortoSipm(nombre) {
  const limpio = String(nombre || '')
    .replace(/\s+/g, ' ')
    .trim()
  if (limpio.length <= 42) return limpio
  return `${limpio.slice(0, 39).trimEnd()}…`
}
