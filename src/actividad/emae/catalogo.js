export const TABLA_EMAE_GENERAL =
  'estimador-mensual-de-actividad-economica-nivel-general'
export const TABLA_EMAE_SECTORES =
  'estimador-mensual-de-actividad-economica-sectores'

export const ORDEN_EMAE_GENERAL =
  'tipo_de_indicador_descripcion,anio,mes,periodo,tipo_de_indicador'
export const ORDEN_EMAE_SECTORES =
  'anio,mes,codigo,descripcion,periodo,tipo_de_indicador'

export const SELECT_EMAE_GENERAL =
  'tipo_de_indicador_descripcion,tipo_de_indicador,periodo,anio,mes,valor,observaciones'
export const SELECT_EMAE_SECTORES =
  'anio,mes,codigo,descripcion,periodo,tipo_de_indicador,valor,observaciones'

export const ANIO_BASE_EMAE = 2004

export const PAGINA_EMAE = 'https://www.indec.gob.ar/Nivel4/Tema/3/9/48'
export const METODOLOGIA_EMAE_PDF =
  'https://www.indec.gob.ar/ftp/cuadros/economia/metodologia_emae_ago_16.pdf'
export const CUADRO_EMAE_XLS =
  'https://www.indec.gob.ar/ftp/cuadros/economia/sh_emae_mensual_base2004.xls'
export const CUADRO_EMAE_SECTORES_XLS =
  'https://www.indec.gob.ar/ftp/cuadros/economia/sh_emae_actividad_base2004.xls'

export const FUENTE_EMAE =
  'INDEC. Estimador mensual de actividad económica (EMAE), base 2004=100. Cuadros sh_emae_mensual_base2004.xls y sh_emae_actividad_base2004.xls. El catálogo API-INDEC (tablas estimador-mensual-de-actividad-economica-nivel-general y estimador-mensual-de-actividad-economica-sectores) queda como respaldo si falla la descarga o el parseo de las planillas, o para completar campos que el xls no traiga.'
export const FUENTE_EMAE_API =
  'INDEC. Estimador mensual de actividad económica (EMAE), base 2004=100. Catálogo API-INDEC, tablas estimador-mensual-de-actividad-economica-nivel-general y estimador-mensual-de-actividad-economica-sectores.'

export const SERIES_GENERAL = [
  {
    campo: 'original',
    descripcion: 'Índice serie original',
  },
  {
    campo: 'desestacionalizada',
    descripcion: 'Índice serie desestacionalizada',
  },
  {
    campo: 'tendenciaCiclo',
    descripcion: 'Índice serie tendencia-ciclo',
  },
  {
    campo: 'variacionInteranual',
    descripcion: 'Var % interanual serie original',
  },
  {
    campo: 'variacionMensual',
    descripcion: 'Var % mensual serie desestacionalizada',
  },
]

export const TIPO_INDICE_SECTOR = 'Índice base 2004=100'
export const TIPO_YOY_SECTOR = 'Variación porcentual interanual'

export const SECTORES_EMAE = [
  {
    id: 'A',
    nombre: 'Agricultura, ganadería, caza y silvicultura',
    nombreCorto: 'Agricultura',
  },
  { id: 'B', nombre: 'Pesca', nombreCorto: 'Pesca' },
  {
    id: 'C',
    nombre: 'Explotación de minas y canteras',
    nombreCorto: 'Minas y canteras',
  },
  {
    id: 'D',
    nombre: 'Industria manufacturera',
    nombreCorto: 'Industria',
  },
  {
    id: 'E',
    nombre: 'Electricidad, gas y agua',
    nombreCorto: 'Electricidad, gas y agua',
  },
  { id: 'F', nombre: 'Construcción', nombreCorto: 'Construcción' },
  {
    id: 'G',
    nombre: 'Comercio mayorista, minorista y reparaciones',
    nombreCorto: 'Comercio',
  },
  {
    id: 'H',
    nombre: 'Hoteles y restaurantes',
    nombreCorto: 'Hoteles y restaurantes',
  },
  {
    id: 'I',
    nombre: 'Transporte y comunicaciones',
    nombreCorto: 'Transporte y comunicaciones',
  },
  {
    id: 'J',
    nombre: 'Intermediación financiera',
    nombreCorto: 'Intermediación financiera',
  },
  {
    id: 'K',
    nombre: 'Actividades inmobiliarias, empresariales y de alquiler',
    nombreCorto: 'Inmobiliarias y empresariales',
  },
  {
    id: 'L',
    nombre:
      'Administración pública y defensa; planes de seguridad social de afiliación obligatoria',
    nombreCorto: 'Administración pública',
  },
  { id: 'M', nombre: 'Enseñanza', nombreCorto: 'Enseñanza' },
  {
    id: 'N',
    nombre: 'Servicios sociales y de salud',
    nombreCorto: 'Salud',
  },
  {
    id: 'O',
    nombre:
      'Otras actividades de servicios comunitarios, sociales y personales',
    nombreCorto: 'Otros servicios',
  },
  {
    id: 'T_S',
    nombre: 'Impuestos netos de subsidios',
    nombreCorto: 'Impuestos netos',
  },
]

export const MESES_EMAE = {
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

export const METODOLOGIA_EMAE =
  'El EMAE usa base 2004 = 100. original, desestacionalizada y tendenciaCiclo son números índice del nivel general. variacionInteranual es la variación porcentual de la serie original respecto del mismo mes del año anterior; variacionMensual es la variación porcentual de la serie desestacionalizada respecto del mes anterior. Las series cubren enero 2004 a la última publicación. Un valor null indica que INDEC no publicó esa celda: la variación interanual del nivel general es null en 2004 y la mensual desestacionalizada es null en enero 2004. Los sectores usan las letras A–O de la ClaNAE 2004 más T_S (Impuestos netos de subsidios). El índice sectorial es serie original. La variación interanual sectorial empieza en enero 2005. INDEC publica incidencias en el informe técnico, pero las planillas y la tabla API de sectores solo traen índice y variación interanual, sin ponderaciones: incidencia queda omitida. Metodología INDEC n.º 20: https://www.indec.gob.ar/ftp/cuadros/economia/metodologia_emae_ago_16.pdf'

function claveSector(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

export function resolverSectorEmae(encabezado) {
  const texto = String(encabezado || '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!texto) return null
  const letra = texto.match(/^([A-O])\s*-/i)
  if (letra) {
    return (
      SECTORES_EMAE.find(item => item.id === letra[1].toUpperCase()) || null
    )
  }
  const clave = claveSector(texto)
  if (clave.includes('impuestos netos')) {
    return SECTORES_EMAE.find(item => item.id === 'T_S') || null
  }
  return (
    SECTORES_EMAE.find(
      item =>
        claveSector(item.nombre) === clave || claveSector(item.id) === clave,
    ) || null
  )
}
