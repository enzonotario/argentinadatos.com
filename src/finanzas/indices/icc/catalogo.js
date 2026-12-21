export const TABLA_ICC = 'icc_precios_construccion'

export const ORDEN_ICC =
  'indicador,codigo_apertura,codigo_CPC_1,clasificador,nivel,descripcion,periodo,anio,mes,tipo_de_indicador,tipo_de_indicador_descripcion,region,unidad_de_medida'

export const SELECT_ICC =
  'codigo_apertura,codigo_CPC_1,clasificador,nivel,descripcion,periodo,anio,mes,tipo_de_indicador,valor'

export const TIPOS_SERIE_ICC = ['Indice', 'v_m', 'v_ia']
export const NIVELES_ICC = [
  'Nivel general',
  'Capitulo',
  'Grupo',
  'Ítems',
  'Producto',
]

export const TIPO_INDICE = 'Indice'
export const TIPO_MOM = 'v_m'
export const TIPO_YOY = 'v_ia'

export const PERIODO_BASE_ICC = '2022-01'
export const ANIO_BASE_ICC = 1993
export const CODIGO_GENERAL_ICC = '0'

export const PAGINA_ICC = 'https://www.indec.gob.ar/Nivel4/Tema/3/5/33'
export const METODOLOGIA_ICC_PDF =
  'https://www.indec.gob.ar/ftp/cuadros/economia/metodologia_icc.pdf'
export const API_ICC = 'https://api.indec.gob.ar/v1/icc_precios_construccion'

export const FUENTE_ICC =
  'INDEC. Índice del costo de la construcción en el Gran Buenos Aires (ICC), base 1993, enero 2022 = 100. Catálogo API-INDEC, tabla icc_precios_construccion.'

export const METODOLOGIA_ICC =
  'El ICC cubre el Gran Buenos Aires desde noviembre 2015. valor es el número índice con enero 2022 = 100 en el nivel general, los capítulos Materiales, Mano de obra y Gastos generales, y los ítems de obra. variacionMensual y variacionInteranual son las variaciones porcentuales publicadas por INDEC; si faltan y hay índice, se calculan a partir del índice. INDEC no publica el número índice de los grupos de mano de obra ni de los productos seleccionados: esas filas traen valor null y solo las variaciones. Los ítems de obra son una apertura paralela al nivel general, no un desglose de los capítulos. Un valor null indica que INDEC no publicó esa celda. Metodología INDEC n.º 9: https://www.indec.gob.ar/ftp/cuadros/economia/metodologia_icc.pdf'

export const NIVEL_ICC = {
  'Nivel general': 'general',
  Capitulo: 'capitulo',
  Grupo: 'grupo',
  Ítems: 'item',
  Producto: 'producto',
}

export function idAperturaIcc(fila) {
  const nivel = fila?.nivel
  const codigo = String(fila?.codigo_apertura || '').trim()
  if (nivel === 'Nivel general' || codigo === CODIGO_GENERAL_ICC) {
    return 'nivel-general'
  }
  if (!codigo) return null
  return codigo.toLowerCase()
}

export function parentAperturaIcc(fila) {
  const id = idAperturaIcc(fila)
  if (!id || id === 'nivel-general') return null
  const nivel = fila?.nivel
  if (nivel === 'Capitulo' || nivel === 'Ítems') return 'nivel-general'
  const codigo = String(fila?.codigo_apertura || '')
  if (nivel === 'Grupo') return codigo.slice(0, 2)
  if (nivel === 'Producto') return codigo.slice(0, 2)
  return 'nivel-general'
}

export function nombreCortoIcc(nombre) {
  const limpio = String(nombre || '')
    .replace(/\s+/g, ' ')
    .trim()
  if (limpio.length <= 42) return limpio
  return `${limpio.slice(0, 39).trimEnd()}…`
}
