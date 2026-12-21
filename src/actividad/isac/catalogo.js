export const PAGINA_ISAC = 'https://www.indec.gob.ar/Nivel4/Tema/3/3/42'
export const METODOLOGIA_ISAC_PDF =
  'https://www.indec.gob.ar/ftp/cuadros/economia/metodologia_isac_2018.pdf'
export const PATRON_ISAC_XLS = /sh_isac_(\d{4})\.xls/i
export const URL_ISAC_XLS_FALLBACK =
  'https://www.indec.gob.ar/ftp/cuadros/economia/sh_isac_2026.xls'

export const ANIO_BASE_ISAC = 2004
export const PERIODO_DESDE_ISAC = '2012-01'

export const HOJA_ISAC_GENERAL = 'Cuadro 1'
export const HOJA_INSUMOS_INDICE = 'Cuadro 2.1'
export const HOJA_INSUMOS_YOY = 'Cuadro 2.2'

export const FUENTE_ISAC =
  'INDEC. Indicador sintético de la actividad de la construcción (ISAC), base 2004=100. Cuadros sh_isac, series desde enero 2012.'

export const INSUMOS_ISAC = [
  {
    id: 'articulos-sanitarios-de-ceramica',
    nombre: 'Artículos sanitarios de cerámica',
    nombreCorto: 'Sanitarios',
    aliases: ['articulos sanitarios de ceramica', 'sanitarios de ceramica'],
  },
  {
    id: 'asfalto',
    nombre: 'Asfalto',
    nombreCorto: 'Asfalto',
    aliases: ['asfalto'],
  },
  {
    id: 'cales',
    nombre: 'Cales',
    nombreCorto: 'Cales',
    aliases: ['cales'],
  },
  {
    id: 'cemento-portland',
    nombre: 'Cemento portland',
    nombreCorto: 'Cemento',
    aliases: ['cemento portland', 'cemento'],
  },
  {
    id: 'hierro-redondo-y-aceros-para-la-construccion',
    nombre: 'Hierro redondo y aceros para la construcción',
    nombreCorto: 'Hierro redondo',
    aliases: ['hierro redondo y aceros para la construccion', 'hierro redondo'],
  },
  {
    id: 'hormigon-elaborado',
    nombre: 'Hormigón elaborado',
    nombreCorto: 'Hormigón',
    aliases: ['hormigon elaborado', 'hormigon'],
  },
  {
    id: 'ladrillos-huecos',
    nombre: 'Ladrillos huecos',
    nombreCorto: 'Ladrillos',
    aliases: ['ladrillos huecos', 'ladrillos'],
  },
  {
    id: 'mosaicos-graniticos-y-calcareos',
    nombre: 'Mosaicos graníticos y calcáreos',
    nombreCorto: 'Mosaicos',
    aliases: ['mosaicos graniticos y calcareos', 'mosaicos'],
  },
  {
    id: 'pinturas-para-construccion',
    nombre: 'Pinturas para construcción',
    nombreCorto: 'Pinturas',
    aliases: [
      'pinturas para construccion',
      'pinturas para la construccion',
      'pinturas',
    ],
  },
  {
    id: 'pisos-y-revestimientos-ceramicos',
    nombre: 'Pisos y revestimientos cerámicos',
    nombreCorto: 'Pisos y revestimientos',
    aliases: ['pisos y revestimientos ceramicos'],
  },
  {
    id: 'placas-de-yeso',
    nombre: 'Placas de yeso',
    nombreCorto: 'Placas de yeso',
    aliases: ['placas de yeso'],
  },
  {
    id: 'yeso',
    nombre: 'Yeso',
    nombreCorto: 'Yeso',
    aliases: ['yeso'],
  },
  {
    id: 'resto',
    nombre: 'Resto',
    nombreCorto: 'Resto',
    aliases: ['resto', 'resto 1'],
  },
]

export const METODOLOGIA_ISAC =
  'El ISAC usa base 2004 = 100 y cubre enero 2012 a la última publicación. original, desestacionalizado y tendenciaCiclo son números índice del nivel general. variacionInteranual es la variación porcentual de la serie original respecto del mismo mes del año anterior; variacionMensual es la variación porcentual de la serie desestacionalizada respecto del mes anterior. Los insumos publican el índice de la serie original y su variación interanual. INDEC agrupa grifería, tubos de acero sin costura y vidrio plano para la construcción en resto por secreto estadístico. Un valor null indica que INDEC no publicó esa celda: las variaciones interanuales de 2012 y la mensual desestacionalizada de enero 2012 son null. El mismo libro trae puestos de trabajo, permisos de edificación y la encuesta cualitativa; esas series no entran en estos endpoints. Metodología INDEC n.º 28: https://www.indec.gob.ar/ftp/cuadros/economia/metodologia_isac_2018.pdf'

export const MESES = {
  enero: 1,
  febrero: 2,
  marzo: 3,
  abril: 4,
  mayo: 5,
  junio: 6,
  julio: 7,
  agosto: 8,
  septiembre: 9,
  setiembre: 9,
  octubre: 10,
  noviembre: 11,
  diciembre: 12,
}

export function slugInsumo(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function claveInsumo(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

const INSUMO_POR_CLAVE = new Map()
for (const item of INSUMOS_ISAC) {
  INSUMO_POR_CLAVE.set(claveInsumo(item.nombre), item)
  INSUMO_POR_CLAVE.set(claveInsumo(item.id.replace(/-/g, ' ')), item)
  for (const alias of item.aliases) {
    INSUMO_POR_CLAVE.set(claveInsumo(alias), item)
  }
}

export function resolverInsumo(encabezado) {
  const clave = claveInsumo(encabezado)
  if (!clave || clave === 'periodo' || clave === 'porcentaje') return null
  if (clave.startsWith('cuadro ') || clave.length > 60) return null
  const conocido = INSUMO_POR_CLAVE.get(clave)
  if (conocido) return conocido
  const id = slugInsumo(encabezado)
  if (!id) return null
  const nombre = String(encabezado).replace(/\s+/g, ' ').trim()
  return {
    id,
    nombre,
    nombreCorto:
      nombre.length <= 42 ? nombre : `${nombre.slice(0, 39).trimEnd()}…`,
    aliases: [],
  }
}

export function urlIsacXls(anio) {
  return `https://www.indec.gob.ar/ftp/cuadros/economia/sh_isac_${anio}.xls`
}
