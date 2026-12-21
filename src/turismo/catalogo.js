export const PAGINA_EOH = 'https://www.indec.gob.ar/Nivel4/Tema/3/13/56'
export const PAGINA_ETI = 'https://www.indec.gob.ar/Nivel4/Tema/3/13/55'
export const PAGINA_TURISMO = 'https://www.indec.gob.ar/Nivel3/Tema/3/13'

export const PATRON_EOH_ZIP = /EOH_cuadros_dic(?:20)?(\d{2})\.zip/i
export const PATRON_EOH_PERNOCTACIONES = /serie_eoh_pernoctaciones\.xlsx/i
export const PATRON_ETI_SALDO = /serie_turismo_receptivo_emisivo\.xlsx/i
export const PATRON_ETI_RECEPTIVO_VIAS =
  /serie_turismo_receptivo_total_vias\.xlsx/i
export const PATRON_ETI_EMISIVO_VIAS = /serie_turismo_emisivo_total_vias\.xlsx/i
export const PATRON_ETI_VIA_AEREA = /series_eti_via_aerea\.xlsx/i
export const PATRON_ETI_EZEIZA_MENSUAL =
  /series_mensual_aeroparque_ezeiza_(\d{4})\.xlsx/i
export const PATRON_ETI_GASTOS_MENSUAL =
  /eti(\d{2})_serie_gastos_mensual\.xlsx/i
export const PATRON_ETI_RECEPTIVO_PAIS = /sh_tur_totalpasos_receptivo_1\.xls/i
export const PATRON_ETI_EMISIVO_PAIS = /sh_tur_totalpasos_emisivo_1\.xls/i

export const URL_EOH_PERNOCTACIONES_FALLBACK =
  'https://www.indec.gob.ar/ftp/cuadros/economia/serie_eoh_pernoctaciones.xlsx'
export const URL_ETI_SALDO_FALLBACK =
  'https://www.indec.gob.ar/ftp/cuadros/economia/serie_turismo_receptivo_emisivo.xlsx'
export const URL_ETI_RECEPTIVO_VIAS_FALLBACK =
  'https://www.indec.gob.ar/ftp/cuadros/economia/serie_turismo_receptivo_total_vias.xlsx'
export const URL_ETI_EMISIVO_VIAS_FALLBACK =
  'https://www.indec.gob.ar/ftp/cuadros/economia/serie_turismo_emisivo_total_vias.xlsx'
export const URL_ETI_VIA_AEREA_FALLBACK =
  'https://www.indec.gob.ar/ftp/cuadros/economia/series_eti_via_aerea.xlsx'
export const URL_ETI_RECEPTIVO_PAIS_FALLBACK =
  'https://www.indec.gob.ar/ftp/cuadros/economia/sh_tur_totalpasos_receptivo_1.xls'
export const URL_ETI_EMISIVO_PAIS_FALLBACK =
  'https://www.indec.gob.ar/ftp/cuadros/economia/sh_tur_totalpasos_emisivo_1.xls'

export const FUENTE_TURISMO =
  'INDEC. Encuesta de Ocupación Hotelera (EOH) y Encuesta de Turismo Internacional (ETI), con registros de la Dirección Nacional de Migraciones para el movimiento por todas las vías.'

export const METODOLOGIA_TURISMO =
  'La EOH mide viajeros, pernoctaciones, ocupación de habitaciones y plazas y estadía media en establecimientos hoteleros y parahoteleros. Las regiones vigentes son CABA, Buenos Aires, Córdoba, Cuyo, Litoral, Norte y Patagonia; INDEC no publica Partidos del GBA por separado. Los anexos anuales EOH_cuadros_dicYY.zip traen un año calendario por mes; el zip más reciente puede cubrir solo hasta el último mes publicado. Un valor null es dato no publicado, secreto (s), no aplicable (///) o coeficiente de variación alto. El signo - se interpreta como 0. La ETI estima turistas receptivos y emisivos. La serie nacional 2016 en adelante usa todas las vías de acceso. Las vías aérea, fluvial/marítima y terrestre cubren 2022 en adelante. País o región de residencia/destino y gasto mensual cubren 2013-2015 (todas las vías, en miles) y el archivo etiYY_serie_gastos_mensual (pasos ETI). El detalle mensual por origen de Ezeiza y Aeroparque sale de series_mensual_aeroparque_ezeiza_YYYY. Córdoba, Mendoza y Cristo Redentor publican cuadros anuales o trimestrales, no una serie mensual histórica, así que no entran en /internacional. turistas, pernoctaciones y gasto se publican en personas, noches y dólares. Fuentes: https://www.indec.gob.ar/Nivel4/Tema/3/13/56 y https://www.indec.gob.ar/Nivel4/Tema/3/13/55'

export const UNIDAD_VIAJEROS = 'viajeros'
export const UNIDAD_TURISTAS = 'turistas'
export const UNIDAD_GASTO = 'dólares estadounidenses'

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

export const REGIONES_EOH = [
  {
    id: 'caba',
    nombre: 'CABA',
    hojas: ['reg caba', 'caba', 'regcaba'],
    provincias: ['02'],
  },
  {
    id: 'buenos-aires',
    nombre: 'Buenos Aires',
    hojas: ['reg ba', 'reg ba', 'buenos aires', 'regba'],
    provincias: ['06'],
  },
  {
    id: 'cordoba',
    nombre: 'Córdoba',
    hojas: ['reg cordoba', 'regcordoba', 'region cordoba', 'region centro'],
    provincias: ['14'],
  },
  {
    id: 'cuyo',
    nombre: 'Cuyo',
    hojas: ['reg cuyo', 'regcuyo', 'region cuyo'],
    provincias: ['46', '50', '70', '74'],
  },
  {
    id: 'litoral',
    nombre: 'Litoral',
    hojas: ['reg litoral', 'reglitoral', 'region litoral'],
    provincias: ['18', '22', '30', '34', '54', '82'],
  },
  {
    id: 'norte',
    nombre: 'Norte',
    hojas: ['reg norte', 'regnorte', 'region norte'],
    provincias: ['10', '38', '66', '86', '90'],
  },
  {
    id: 'patagonia',
    nombre: 'Patagonia',
    hojas: ['reg patagonia', 'regpatagonia', 'region patagonia'],
    provincias: ['26', '42', '58', '62', '78', '94'],
  },
]

export const TOTAL_EOH = {
  id: 'total',
  nombre: 'Total país',
  hojas: ['total pais', 'total del pais', 'total'],
}

export const DESTINOS_EOH = [
  {
    id: 'caba',
    nombre: 'Ciudad de Buenos Aires',
    provinciaId: '02',
    regionId: 'caba',
    aliases: [
      'caba',
      'ciudad de buenos aires',
      'ciudad autonoma de buenos aires',
      'reg caba',
    ],
  },
  {
    id: 'mar-del-plata',
    nombre: 'Mar del Plata',
    provinciaId: '06',
    regionId: 'buenos-aires',
    aliases: ['mar del plata'],
  },
  {
    id: 'bahia-blanca',
    nombre: 'Bahía Blanca',
    provinciaId: '06',
    regionId: 'buenos-aires',
    aliases: ['bahia blanca'],
  },
  {
    id: 'pinamar',
    nombre: 'Pinamar',
    provinciaId: '06',
    regionId: 'buenos-aires',
    aliases: ['pinamar'],
  },
  {
    id: 'tandil',
    nombre: 'Tandil',
    provinciaId: '06',
    regionId: 'buenos-aires',
    aliases: ['tandil'],
  },
  {
    id: 'villa-gesell',
    nombre: 'Villa Gesell',
    provinciaId: '06',
    regionId: 'buenos-aires',
    aliases: ['villa gesell', 'gesell'],
  },
  {
    id: 'miramar',
    nombre: 'Miramar',
    provinciaId: '06',
    regionId: 'buenos-aires',
    aliases: ['miramar'],
  },
  {
    id: 'cordoba',
    nombre: 'Ciudad de Córdoba',
    provinciaId: '14',
    regionId: 'cordoba',
    aliases: ['cordoba', 'ciudad de cordoba'],
  },
  {
    id: 'la-falda',
    nombre: 'La Falda',
    provinciaId: '14',
    regionId: 'cordoba',
    aliases: ['la falda'],
  },
  {
    id: 'mina-clavero',
    nombre: 'Mina Clavero',
    provinciaId: '14',
    regionId: 'cordoba',
    aliases: ['mina clavero'],
  },
  {
    id: 'rio-cuarto',
    nombre: 'Río Cuarto',
    provinciaId: '14',
    regionId: 'cordoba',
    aliases: ['rio cuarto'],
  },
  {
    id: 'villa-carlos-paz',
    nombre: 'Villa Carlos Paz',
    provinciaId: '14',
    regionId: 'cordoba',
    aliases: ['villa carlos paz', 'carlos paz'],
  },
  {
    id: 'villa-general-belgrano',
    nombre: 'Villa General Belgrano',
    provinciaId: '14',
    regionId: 'cordoba',
    aliases: ['villa general belgrano', 'villa gral belgrano'],
  },
  {
    id: 'la-rioja',
    nombre: 'Ciudad de La Rioja',
    provinciaId: '46',
    regionId: 'cuyo',
    aliases: ['la rioja', 'ciudad de la rioja'],
  },
  {
    id: 'mendoza',
    nombre: 'Ciudad de Mendoza',
    provinciaId: '50',
    regionId: 'cuyo',
    aliases: ['mendoza', 'ciudad de mendoza'],
  },
  {
    id: 'malargue',
    nombre: 'Malargüe - Las Leñas',
    provinciaId: '50',
    regionId: 'cuyo',
    aliases: ['malargue', 'malargue las lenas'],
  },
  {
    id: 'san-rafael',
    nombre: 'San Rafael',
    provinciaId: '50',
    regionId: 'cuyo',
    aliases: ['san rafael'],
  },
  {
    id: 'valle-de-uco',
    nombre: 'Valle de Uco',
    provinciaId: '50',
    regionId: 'cuyo',
    aliases: ['valle de uco'],
  },
  {
    id: 'san-juan',
    nombre: 'Ciudad de San Juan',
    provinciaId: '70',
    regionId: 'cuyo',
    aliases: ['san juan', 'ciudad de san juan'],
  },
  {
    id: 'san-luis',
    nombre: 'Ciudad de San Luis',
    provinciaId: '74',
    regionId: 'cuyo',
    aliases: ['san luis', 'ciudad de san luis'],
  },
  {
    id: 'merlo',
    nombre: 'Villa de Merlo',
    provinciaId: '74',
    regionId: 'cuyo',
    aliases: ['merlo', 'villa de merlo'],
  },
  {
    id: 'santa-fe',
    nombre: 'Ciudad de Santa Fe',
    provinciaId: '82',
    regionId: 'litoral',
    aliases: ['santa fe', 'ciudad de santa fe'],
  },
  {
    id: 'rafaela',
    nombre: 'Rafaela',
    provinciaId: '82',
    regionId: 'litoral',
    aliases: ['rafaela'],
  },
  {
    id: 'rosario',
    nombre: 'Rosario',
    provinciaId: '82',
    regionId: 'litoral',
    aliases: ['rosario'],
  },
  {
    id: 'gualeguaychu',
    nombre: 'Gualeguaychú',
    provinciaId: '30',
    regionId: 'litoral',
    aliases: ['gualeguaychu'],
  },
  {
    id: 'parana',
    nombre: 'Paraná',
    provinciaId: '30',
    regionId: 'litoral',
    aliases: ['parana'],
  },
  {
    id: 'posadas',
    nombre: 'Posadas',
    provinciaId: '54',
    regionId: 'litoral',
    aliases: ['posadas'],
  },
  {
    id: 'puerto-iguazu',
    nombre: 'Puerto Iguazú',
    provinciaId: '54',
    regionId: 'litoral',
    aliases: ['puerto iguazu', 'iguazu'],
  },
  {
    id: 'formosa',
    nombre: 'Formosa',
    provinciaId: '34',
    regionId: 'litoral',
    aliases: ['formosa'],
  },
  {
    id: 'corrientes',
    nombre: 'Corrientes',
    provinciaId: '18',
    regionId: 'litoral',
    aliases: ['corrientes'],
  },
  {
    id: 'resistencia',
    nombre: 'Resistencia',
    provinciaId: '22',
    regionId: 'litoral',
    aliases: ['resistencia'],
  },
  {
    id: 'cafayate',
    nombre: 'Cafayate',
    provinciaId: '66',
    regionId: 'norte',
    aliases: ['cafayate'],
  },
  {
    id: 'salta',
    nombre: 'Ciudad de Salta',
    provinciaId: '66',
    regionId: 'norte',
    aliases: ['salta', 'ciudad de salta'],
  },
  {
    id: 'catamarca',
    nombre: 'Ciudad de Catamarca',
    provinciaId: '10',
    regionId: 'norte',
    aliases: ['catamarca', 'ciudad de catamarca'],
  },
  {
    id: 'jujuy',
    nombre: 'Ciudad de Jujuy',
    provinciaId: '38',
    regionId: 'norte',
    aliases: ['jujuy', 'ciudad de jujuy'],
  },
  {
    id: 'quebrada-de-humahuaca',
    nombre: 'Quebrada de Humahuaca',
    provinciaId: '38',
    regionId: 'norte',
    aliases: ['quebrada de humahuaca', 'quebrada'],
  },
  {
    id: 'valles-jujenos',
    nombre: 'Valles Jujeños',
    provinciaId: '38',
    regionId: 'norte',
    aliases: ['valles jujenos', 'valles'],
  },
  {
    id: 'yungas-jujenas',
    nombre: 'Yungas Jujeñas',
    provinciaId: '38',
    regionId: 'norte',
    aliases: ['yungas jujenas', 'yungas'],
  },
  {
    id: 'santiago-del-estero',
    nombre: 'Ciudad de Santiago del Estero',
    provinciaId: '86',
    regionId: 'norte',
    aliases: ['santiago del estero', 'ciudad de santiago del estero'],
  },
  {
    id: 'termas-de-rio-hondo',
    nombre: 'Termas de Río Hondo',
    provinciaId: '86',
    regionId: 'norte',
    aliases: ['termas de rio hondo', 'termas'],
  },
  {
    id: 'tucuman',
    nombre: 'Ciudad de Tucumán',
    provinciaId: '90',
    regionId: 'norte',
    aliases: ['tucuman', 'ciudad de tucuman'],
  },
  {
    id: 'neuquen',
    nombre: 'Neuquén',
    provinciaId: '58',
    regionId: 'patagonia',
    aliases: ['neuquen'],
  },
  {
    id: 'san-martin-de-los-andes',
    nombre: 'San Martín de los Andes',
    provinciaId: '58',
    regionId: 'patagonia',
    aliases: ['san martin de los andes', 'san martin de las andes'],
  },
  {
    id: 'villa-la-angostura',
    nombre: 'Villa La Angostura',
    provinciaId: '58',
    regionId: 'patagonia',
    aliases: ['villa la angostura', 'angostura'],
  },
  {
    id: 'san-carlos-de-bariloche',
    nombre: 'San Carlos de Bariloche',
    provinciaId: '62',
    regionId: 'patagonia',
    aliases: ['san carlos de bariloche', 'bariloche'],
  },
  {
    id: 'las-grutas',
    nombre: 'Las Grutas',
    provinciaId: '62',
    regionId: 'patagonia',
    aliases: ['las grutas'],
  },
  {
    id: 'viedma',
    nombre: 'Viedma',
    provinciaId: '62',
    regionId: 'patagonia',
    aliases: ['viedma'],
  },
  {
    id: 'puerto-madryn',
    nombre: 'Puerto Madryn',
    provinciaId: '26',
    regionId: 'patagonia',
    aliases: ['puerto madryn', 'madryn'],
  },
  {
    id: 'el-calafate',
    nombre: 'El Calafate',
    provinciaId: '78',
    regionId: 'patagonia',
    aliases: ['el calafate', 'calafate'],
  },
  {
    id: 'rio-gallegos',
    nombre: 'Río Gallegos',
    provinciaId: '78',
    regionId: 'patagonia',
    aliases: ['rio gallegos'],
  },
  {
    id: 'ushuaia',
    nombre: 'Ushuaia',
    provinciaId: '94',
    regionId: 'patagonia',
    aliases: ['ushuaia'],
  },
  {
    id: 'santa-rosa',
    nombre: 'Santa Rosa',
    provinciaId: '42',
    regionId: 'patagonia',
    aliases: ['santa rosa'],
  },
]

export const PASOS_ETI = [
  { id: 'total-vias', nombre: 'Total de vías' },
  { id: 'via-aerea', nombre: 'Vía aérea' },
  { id: 'via-fluvial', nombre: 'Vía fluvial/marítima' },
  { id: 'via-terrestre', nombre: 'Vía terrestre' },
  { id: 'ezeiza-aeroparque', nombre: 'Ezeiza y Aeroparque' },
  { id: 'total-pasos-eti', nombre: 'Total de pasos ETI' },
  { id: 'puerto-buenos-aires', nombre: 'Puerto de Buenos Aires' },
  { id: 'cordoba', nombre: 'Aeropuerto de Córdoba' },
  { id: 'mendoza', nombre: 'Aeropuerto de Mendoza' },
  { id: 'cristo-redentor', nombre: 'Cristo Redentor' },
]

export const ORIGENES_ETI = [
  { id: 'bolivia', nombre: 'Bolivia' },
  { id: 'brasil', nombre: 'Brasil' },
  { id: 'chile', nombre: 'Chile' },
  { id: 'paraguay', nombre: 'Paraguay' },
  { id: 'uruguay', nombre: 'Uruguay' },
  { id: 'estados-unidos-y-canada', nombre: 'Estados Unidos y Canadá' },
  { id: 'resto-de-america', nombre: 'Resto de América' },
  { id: 'europa', nombre: 'Europa' },
  { id: 'resto-del-mundo', nombre: 'Resto del mundo' },
]
