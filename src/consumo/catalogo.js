export const URL_BASE_CUADROS_CONSUMO =
  'https://www.indec.gob.ar/ftp/cuadros/economia'

export const ARCHIVO_SUPERMERCADOS = 'serie_supermercados.xlsx'
export const ARCHIVO_AUTOSERVICIOS = 'serie_autoservicios_mayoristas.xlsx'

export const URL_SERIE_SUPERMERCADOS = `${URL_BASE_CUADROS_CONSUMO}/${ARCHIVO_SUPERMERCADOS}`
export const URL_SERIE_AUTOSERVICIOS = `${URL_BASE_CUADROS_CONSUMO}/${ARCHIVO_AUTOSERVICIOS}`

export const PAGINA_SUPERMERCADOS =
  'https://www.indec.gob.ar/indec/web/Nivel4-Tema-3-1-34'
export const METODOLOGIA_SUPERMERCADOS_PDF =
  'https://www.indec.gob.ar/ftp/cuadros/economia/metodologia30_supermercados_mayoristas.pdf'
export const NOTA_METODOLOGICA_SUPERMERCADOS_PDF =
  'https://www.indec.gob.ar/ftp/cuadros/economia/nota_metodologica_supermercados.pdf'
export const ACTUALIZACION_METODOLOGICA_PDF =
  'https://www.indec.gob.ar/ftp/cuadros/economia/actualizacion_metodologica_supermercados_mayoristas.pdf'

export const UNIDAD_VENTAS = 'miles de pesos'
export const UNIDAD_CONSTANTES = 'miles de pesos a precios de 2017'
export const UNIDAD_SUPERFICIE = 'metros cuadrados'
export const UNIDAD_BOCAS = 'unidades'

export const FUENTE_SUPERMERCADOS =
  'INDEC. Encuesta de Supermercados. Series desde enero de 2017: serie_supermercados.xlsx.'

export const FUENTE_AUTOSERVICIOS =
  'INDEC. Encuesta de Autoservicios Mayoristas. Series desde enero de 2017: serie_autoservicios_mayoristas.xlsx.'

export const METODOLOGIA_CONSUMO =
  'Las ventas a precios corrientes están en miles de pesos, con IVA y netas de descuentos, según las series oficiales de INDEC desde enero de 2017. Las ventas a precios constantes están en miles de pesos a precios promedio de 2017 y solo se publican para el total nacional. Los rubros, medios de pago y canales corresponden a precios corrientes. INDEC parte la provincia de Buenos Aires en 24 partidos del Gran Buenos Aires (gba-24) y el resto de Buenos Aires (resto-buenos-aires); ambas usan provinciaId 06. Un valor null indica secreto estadístico (signo s) u otra celda no publicada. Las series de personal ocupado y de ventas constantes por jurisdicción no están en estos libros. Metodología: https://www.indec.gob.ar/ftp/cuadros/economia/metodologia30_supermercados_mayoristas.pdf'

export const RUBROS_SUPERMERCADOS = [
  { id: 'bebidas', nombre: 'Bebidas', encabezados: ['Bebidas'] },
  { id: 'almacen', nombre: 'Almacén', encabezados: ['Almacén', 'Almacen'] },
  {
    id: 'panaderia',
    nombre: 'Panadería',
    encabezados: ['Panadería', 'Panaderia'],
  },
  { id: 'lacteos', nombre: 'Lácteos', encabezados: ['Lácteos', 'Lacteos'] },
  { id: 'carnes', nombre: 'Carnes', encabezados: ['Carnes'] },
  {
    id: 'verduleria-fruteria',
    nombre: 'Verdulería y frutería',
    encabezados: ['Verdulería y frutería', 'Verduleria y fruteria'],
  },
  {
    id: 'alimentos-preparados-rotiseria',
    nombre: 'Alimentos preparados y rotisería',
    encabezados: [
      'Alimentos preparados y rotisería',
      'Alimentos preparados y rotiseria',
    ],
  },
  {
    id: 'limpieza-perfumeria',
    nombre: 'Artículos de limpieza y perfumería',
    encabezados: [
      'Artículos de limpieza y perfumería',
      'Articulos de limpieza y perfumeria',
    ],
  },
  {
    id: 'indumentaria-calzado-textiles',
    nombre: 'Indumentaria, calzado y textiles para el hogar',
    encabezados: ['Indumentaria, calzado y textiles para el hogar'],
  },
  {
    id: 'electronicos-hogar',
    nombre: 'Electrónicos y artículos para el hogar',
    encabezados: [
      'Electrónicos y artículos para el hogar',
      'Electronicos y articulos para el hogar',
    ],
  },
  { id: 'otros', nombre: 'Otros', encabezados: ['Otros'] },
]

export const RUBROS_AUTOSERVICIOS = RUBROS_SUPERMERCADOS.filter(
  rubro => rubro.id !== 'alimentos-preparados-rotiseria',
)

export const MEDIOS_DE_PAGO = [
  { id: 'efectivo', nombre: 'Efectivo', encabezados: ['Efectivo'] },
  {
    id: 'debito',
    nombre: 'Tarjetas de débito',
    encabezados: ['Tarjetas de débito', 'Tarjetas de debito'],
  },
  {
    id: 'credito',
    nombre: 'Tarjetas de crédito',
    encabezados: ['Tarjetas de crédito', 'Tarjetas de credito'],
  },
  {
    id: 'otros',
    nombre: 'Otros medios',
    encabezados: ['Otros medios', 'Otros medios de pago'],
  },
]

export const CANALES = [
  {
    id: 'salon',
    nombre: 'Salón de ventas',
    encabezados: ['Salón de ventas', 'Salon de ventas'],
  },
  {
    id: 'online',
    nombre: 'Canales online',
    encabezados: ['Canales online', 'Canales on-line', 'Canales On-line'],
  },
]

export const JURISDICCIONES_SUPERMERCADOS = [
  {
    id: '02',
    nombre: 'Ciudad Autónoma de Buenos Aires',
    provinciaId: '02',
    encabezados: [
      'Ciudad Autónoma de Buenos Aires',
      'Ciudad Autonoma de Buenos Aires',
      'Ciudad de Buenos Aires',
    ],
  },
  {
    id: 'gba-24',
    nombre: '24 partidos del Gran Buenos Aires',
    provinciaId: '06',
    encabezados: ['24 partidos del Gran Buenos Aires', '24 partidos del GBA'],
  },
  {
    id: 'resto-buenos-aires',
    nombre: 'Resto de Buenos Aires',
    provinciaId: '06',
    encabezados: ['Resto de Buenos Aires'],
  },
  {
    id: '10',
    nombre: 'Catamarca',
    provinciaId: '10',
    encabezados: ['Catamarca'],
  },
  { id: '22', nombre: 'Chaco', provinciaId: '22', encabezados: ['Chaco'] },
  { id: '26', nombre: 'Chubut', provinciaId: '26', encabezados: ['Chubut'] },
  {
    id: '14',
    nombre: 'Córdoba',
    provinciaId: '14',
    encabezados: ['Córdoba', 'Cordoba'],
  },
  {
    id: '18',
    nombre: 'Corrientes',
    provinciaId: '18',
    encabezados: ['Corrientes'],
  },
  {
    id: '30',
    nombre: 'Entre Ríos',
    provinciaId: '30',
    encabezados: ['Entre Ríos', 'Entre Rios'],
  },
  { id: '34', nombre: 'Formosa', provinciaId: '34', encabezados: ['Formosa'] },
  { id: '38', nombre: 'Jujuy', provinciaId: '38', encabezados: ['Jujuy'] },
  {
    id: '42',
    nombre: 'La Pampa',
    provinciaId: '42',
    encabezados: ['La Pampa'],
  },
  {
    id: '46',
    nombre: 'La Rioja',
    provinciaId: '46',
    encabezados: ['La Rioja'],
  },
  { id: '50', nombre: 'Mendoza', provinciaId: '50', encabezados: ['Mendoza'] },
  {
    id: '54',
    nombre: 'Misiones',
    provinciaId: '54',
    encabezados: ['Misiones'],
  },
  {
    id: '58',
    nombre: 'Neuquén',
    provinciaId: '58',
    encabezados: ['Neuquén', 'Neuquen'],
  },
  {
    id: '62',
    nombre: 'Río Negro',
    provinciaId: '62',
    encabezados: ['Río Negro', 'Rio Negro'],
  },
  { id: '66', nombre: 'Salta', provinciaId: '66', encabezados: ['Salta'] },
  {
    id: '70',
    nombre: 'San Juan',
    provinciaId: '70',
    encabezados: ['San Juan'],
  },
  {
    id: '74',
    nombre: 'San Luis',
    provinciaId: '74',
    encabezados: ['San Luis'],
  },
  {
    id: '78',
    nombre: 'Santa Cruz',
    provinciaId: '78',
    encabezados: ['Santa Cruz'],
  },
  {
    id: '82',
    nombre: 'Santa Fe',
    provinciaId: '82',
    encabezados: ['Santa Fe'],
  },
  {
    id: '86',
    nombre: 'Santiago del Estero',
    provinciaId: '86',
    encabezados: ['Santiago del Estero'],
  },
  {
    id: '94',
    nombre: 'Tierra del Fuego',
    provinciaId: '94',
    encabezados: [
      'Tierra del Fuego',
      'Tierra del Fuego, Antártida e Islas del Atlántico Sur',
    ],
  },
  {
    id: '90',
    nombre: 'Tucumán',
    provinciaId: '90',
    encabezados: ['Tucumán', 'Tucuman'],
  },
]

export const TOTAL_PAIS = {
  id: '00',
  nombre: 'Total del país',
  encabezados: ['Total del país', 'Total del pais', 'Total'],
}
