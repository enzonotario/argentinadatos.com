export const TABLA_IPI_MANUFACTURERO = 'ipi_manufacturero'
export const TABLA_IPI_MINERO = 'ipi_minero'

export const ORDEN_IPI_MANUFACTURERO =
  'periodo,indicador,cuadro_web,codigo_CLaNAE_2004,descripcion,serie,tipo_de_indicador'
export const ORDEN_IPI_MINERO =
  'periodo,anio,mes,indicador,cuadro_web,codigo_ClaNAE_2010,codigo_CPC_2_1,serie,descripcion,tipo_de_indicador,unidad_de_medida'

export const SELECT_IPI_MANUFACTURERO =
  'periodo,anio,mes,cuadro_web,codigo_CLaNAE_2004,descripcion,serie,tipo_de_indicador,valor'
export const SELECT_IPI_MINERO =
  'periodo,anio,mes,cuadro_web,codigo_ClaNAE_2010,codigo_CPC_2_1,descripcion,serie,tipo_de_indicador,unidad_de_medida,valor'

export const ANIO_BASE_IPI_MANUFACTURERO = 2004
export const ANIO_BASE_IPI_MINERO = 2016

export const CODIGO_GENERAL_MANUFACTURERO = 'D'
export const CODIGO_GENERAL_MINERO = 'B'

export const PAGINA_IPI_MANUFACTURERO =
  'https://www.indec.gob.ar/Nivel4/Tema/3/6/14'
export const PAGINA_IPI_MINERO = 'https://www.indec.gob.ar/Nivel4/Tema/3/6/13'
export const METODOLOGIA_IPI_MANUFACTURERO_PDF =
  'https://www.indec.gob.ar/ftp/cuadros/economia/metodologia_ipi_manufacturero_2019.pdf'
export const METODOLOGIA_IPI_MINERO_PDF =
  'https://www.indec.gob.ar/ftp/cuadros/economia/metodologia_ipi_minero.pdf'
export const API_IPI_MANUFACTURERO =
  'https://api.indec.gob.ar/v1/ipi_manufacturero'
export const API_IPI_MINERO = 'https://api.indec.gob.ar/v1/ipi_minero'

export const FUENTE_IPI =
  'INDEC. Índice de producción industrial manufacturero (base 2004=100) e índice de producción industrial minero (base 2016=100). Catálogo API-INDEC, tablas ipi_manufacturero e ipi_minero.'

export const TIPO_INDICE = 'Índice'
export const TIPO_YOY = 'Variación interanual'
export const TIPO_MOM = 'Variación intermensual'

export const SERIE_ORIGINAL = 'serie original'
export const SERIE_DESESTACIONALIZADA = 'serie desestacionalizada'
export const SERIE_TENDENCIA = 'serie tendencia-ciclo'

export const CUADROS_INDICE_MINERO = [
  'Cuadro 1',
  'Cuadro 2',
  'Cuadro 3',
  'Cuadro 4',
]

export const GRUPOS_MINERO = ['06 y 09.1', '07.10 y 07.29', '05.100 y 08']

export const DIVISIONES_MANUFACTURERO = [
  {
    id: '15',
    nombre: 'Alimentos y bebidas',
    nombreCorto: 'Alimentos y bebidas',
  },
  {
    id: '16',
    nombre: 'Productos de tabaco',
    nombreCorto: 'Tabaco',
  },
  {
    id: '17',
    nombre: 'Productos textiles',
    nombreCorto: 'Textiles',
  },
  {
    id: '18-19',
    nombre: 'Prendas de vestir, cuero y calzado',
    nombreCorto: 'Vestir, cuero y calzado',
  },
  {
    id: '20-22',
    nombre: 'Madera, papel, edición e impresión',
    nombreCorto: 'Madera, papel e impresión',
  },
  {
    id: '23',
    nombre: 'Refinación del petróleo, coque y combustible nuclear',
    nombreCorto: 'Refinación del petróleo',
  },
  {
    id: '24',
    nombre: 'Sustancias y productos químicos',
    nombreCorto: 'Químicos',
  },
  {
    id: '25',
    nombre: 'Productos de caucho y plástico',
    nombreCorto: 'Caucho y plástico',
  },
  {
    id: '26',
    nombre: 'Productos minerales no metálicos',
    nombreCorto: 'Minerales no metálicos',
  },
  {
    id: '27',
    nombre: 'Industrias metálicas básicas',
    nombreCorto: 'Metálicas básicas',
  },
  {
    id: '28',
    nombre: 'Productos de metal',
    nombreCorto: 'Productos de metal',
  },
  {
    id: '29',
    nombre: 'Maquinaria y equipo',
    nombreCorto: 'Maquinaria y equipo',
  },
  {
    id: '30-33',
    nombre: 'Otros equipos, aparatos e instrumentos',
    nombreCorto: 'Equipos e instrumentos',
  },
  {
    id: '34',
    nombre: 'Vehículos automotores, carrocerías, remolques y autopartes',
    nombreCorto: 'Vehículos automotores',
  },
  {
    id: '35',
    nombre: 'Otro equipo de transporte',
    nombreCorto: 'Otro equipo de transporte',
  },
  {
    id: '36-38',
    nombre: 'Muebles y colchones, y otras industrias manufactureras',
    nombreCorto: 'Muebles y otras industrias',
  },
]

export const NOMBRES_CORTOS_MINERO = {
  B: 'Nivel general',
  '06 y 09.1|12010/20 y 86221': 'Petróleo, gas y servicios',
  '06.100|12010': 'Petróleo crudo',
  '06.200|12020': 'Gas natural',
  '09.100|86221': 'Servicios de apoyo',
  '07.10 y 07.29|14100 y 14210/41/42/90': 'Minerales metalíferos',
  '05.100 y 08|110, 151/2/3/4 y 161/2/3': 'No metalíferos y rocas',
}

export const METODOLOGIA_IPI =
  'El IPI manufacturero usa base 2004 = 100 y cubre enero 2016 a la última publicación. El IPI minero usa base 2016 = 100 y cubre enero 2017 a la última publicación. original, desestacionalizada y tendenciaCiclo son números índice del nivel general. variacionInteranual es la variación porcentual de la serie original respecto del mismo mes del año anterior; variacionMensual es la variación porcentual de la serie desestacionalizada respecto del mes anterior. Las aperturas manufactureras incluyen las 16 divisiones y sus ramas ClaNAE 2004. Las aperturas mineras incluyen grupos, subgrupos y productos de los cuadros de índice; se omiten las unidades físicas de petróleo, gas y litio. Un valor null indica que INDEC no publicó esa celda: la variación interanual del primer año de cada índice es null, y algunas ramas manufactureras tienen secreto estadístico. Metodología IPI manufacturero: https://www.indec.gob.ar/ftp/cuadros/economia/metodologia_ipi_manufacturero_2019.pdf. Metodología IPI minero: https://www.indec.gob.ar/ftp/cuadros/economia/metodologia_ipi_minero.pdf'

export function serieNormalizada(serie) {
  return String(serie || '')
    .trim()
    .toLowerCase()
}

export function idDivisionManufacturero(codigo) {
  return String(codigo || '').trim()
}

export function parentDivisionManufacturero(codigo) {
  const id = idDivisionManufacturero(codigo)
  if (!id || id === CODIGO_GENERAL_MANUFACTURERO) return null
  if (DIVISIONES_MANUFACTURERO.some(item => item.id === id)) {
    return CODIGO_GENERAL_MANUFACTURERO
  }
  if (id.startsWith('18') || id.startsWith('19')) return '18-19'
  if (id.startsWith('20') || id.startsWith('21') || id.startsWith('22')) {
    return '20-22'
  }
  if (
    id.startsWith('30') ||
    id.startsWith('31') ||
    id.startsWith('32') ||
    id.startsWith('33')
  ) {
    return '30-33'
  }
  if (id.startsWith('36') || id.startsWith('37') || id.startsWith('38')) {
    return '36-38'
  }
  return id.slice(0, 2)
}

export function nivelDivisionManufacturero(codigo) {
  const id = idDivisionManufacturero(codigo)
  if (id === CODIGO_GENERAL_MANUFACTURERO) return 'general'
  if (DIVISIONES_MANUFACTURERO.some(item => item.id === id)) return 'division'
  return 'rama'
}

export function idItemMinero(fila) {
  const clanae = String(fila?.codigo_ClaNAE_2010 || '').trim()
  if (clanae === CODIGO_GENERAL_MINERO) return CODIGO_GENERAL_MINERO
  const cpc = String(fila?.codigo_CPC_2_1 || '').trim()
  return `${clanae}|${cpc}`
}

export function nombreCorto(id, nombre) {
  if (NOMBRES_CORTOS_MINERO[id]) return NOMBRES_CORTOS_MINERO[id]
  const division = DIVISIONES_MANUFACTURERO.find(item => item.id === id)
  if (division) return division.nombreCorto
  if (id === CODIGO_GENERAL_MANUFACTURERO) return 'Nivel general'
  const limpio = String(nombre || id)
    .replace(/\s+/g, ' ')
    .trim()
  if (limpio.length <= 42) return limpio
  return `${limpio.slice(0, 39).trimEnd()}…`
}
