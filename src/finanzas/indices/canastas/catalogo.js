export const TABLA_CANASTAS = 'valorizacion_canastas_cba_cbt'
export const TABLA_CRIANZA = 'canasta-crianza'

export const ORDEN_CANASTAS =
  'clasificador,nivel,codigo,descripcion,periodo,anio,mes,indicador,tipo_de_indicador,tipo_de_indicador_descripcion,region,unidad_de_medida'

export const ORDEN_CRIANZA = 'Periodo'

export const SELECT_CANASTAS =
  'clasificador,nivel,codigo,descripcion,periodo,anio,mes,indicador,tipo_de_indicador,region,unidad_de_medida,valor,valor_null'

export const PAGINA_CANASTAS = 'https://www.indec.gob.ar/Nivel4/Tema/4/43/149'

export const PAGINA_CRIANZA = 'https://www.indec.gob.ar/Nivel4/Tema/4/43/173'

export const SERIE_CANASTAS_XLS =
  'https://www.indec.gob.ar/ftp/cuadros/sociedad/serie_cba_cbt.xls'

export const METODOLOGIA_POBREZA_PDF =
  'https://www.indec.gob.ar/ftp/cuadros/sociedad/EPH_metodologia_22_pobreza.pdf'

export const METODOLOGIA_CRIANZA_PDF =
  'https://www.indec.gob.ar/ftp/cuadros/sociedad/metodologia_costo_de_consumos_y_cuidados.pdf'

export const FUENTE_CANASTAS =
  'INDEC. Valorización mensual de la canasta básica alimentaria y de la canasta básica total. Catálogo API-INDEC, tabla valorizacion_canastas_cba_cbt.'

export const FUENTE_CRIANZA =
  'INDEC. Valorización mensual de la canasta de crianza de la primera infancia, la niñez y la adolescencia. Catálogo API-INDEC, tabla canasta-crianza.'

export const METODOLOGIA_CANASTAS =
  'cba y cbt son valores mensuales en pesos por adulto equivalente: la CBA es la línea de indigencia y la CBT es la línea de pobreza. inversaCoeficienteEngel es la inversa del coeficiente de Engel que INDEC usa para pasar de CBA a CBT. El catálogo API-INDEC publica estas series solo para Gran Buenos Aires, desde abril de 2016. La tabla de unidades consumidoras sale de Metodología INDEC n.º 22, anexo 7.1, y de la hoja Tabla de adulto equivalente de serie_cba_cbt.xls. Los hogares de referencia usan esa tabla: hogar 1 suma 2,46 adultos equivalentes, hogar 2 suma 3,09 y hogar 3 suma 3,25. Un hogar cualquiera se valoriza multiplicando cba o cbt por la suma de unidades consumidoras de sus integrantes. Metodología: https://www.indec.gob.ar/ftp/cuadros/sociedad/EPH_metodologia_22_pobreza.pdf. Serie oficial: https://www.indec.gob.ar/ftp/cuadros/sociedad/serie_cba_cbt.xls'

export const METODOLOGIA_HOGARES =
  'Cada fila trae la CBA y la CBT mensuales publicadas por INDEC para los tres hogares de referencia del Gran Buenos Aires. Esos valores equivalen a la canasta del adulto equivalente multiplicada por 2,46 (hogar 1), 3,09 (hogar 2) o 3,25 (hogar 3); INDEC puede redondear el producto al centavo. Hogar 1: mujer de 35 años, hijo de 18 y madre de 61. Hogar 2: varón de 35, mujer de 31, hijo de 6 e hija de 8. Hogar 3: varón y mujer de 30 años e hijos de 5, 3 y 1. La tabla de unidades consumidoras está en /v1/finanzas/indices/canastas/meta. Metodología INDEC n.º 22: https://www.indec.gob.ar/ftp/cuadros/sociedad/EPH_metodologia_22_pobreza.pdf'

export const METODOLOGIA_CRIANZA =
  'La canasta de crianza cubre Gran Buenos Aires desde enero de 2020 y se estima para cuatro tramos: menor-1, 1-3, 4-5 y 6-12. bienesServicios es el costo de bienes y servicios; cuidado es la valorización del tiempo de cuidado; total es la suma de ambos componentes. Los tramos siguen los niveles de escolarización y las horas teóricas de cuidado. Metodología: https://www.indec.gob.ar/ftp/cuadros/sociedad/metodologia_costo_de_consumos_y_cuidados.pdf'

export const REGIONES_CANASTAS = [
  { id: 'gba', nombre: 'Gran Buenos Aires', fuente: 'GBA' },
  { id: 'pampeana', nombre: 'Pampeana', fuente: 'Pampeana' },
  { id: 'noreste', nombre: 'Noreste', fuente: 'Noreste' },
  { id: 'noroeste', nombre: 'Noroeste', fuente: 'Noroeste' },
  { id: 'cuyo', nombre: 'Cuyo', fuente: 'Cuyo' },
  { id: 'patagonia', nombre: 'Patagonia', fuente: 'Patagonia' },
]

export const UNIDADES_CONSUMIDORAS = [
  { edad: 'menor-1', etiqueta: 'Menor de 1 año', mujer: 0.35, varon: 0.35 },
  { edad: '1', etiqueta: '1 año', mujer: 0.37, varon: 0.37 },
  { edad: '2', etiqueta: '2 años', mujer: 0.46, varon: 0.46 },
  { edad: '3', etiqueta: '3 años', mujer: 0.51, varon: 0.51 },
  { edad: '4', etiqueta: '4 años', mujer: 0.55, varon: 0.55 },
  { edad: '5', etiqueta: '5 años', mujer: 0.6, varon: 0.6 },
  { edad: '6', etiqueta: '6 años', mujer: 0.64, varon: 0.64 },
  { edad: '7', etiqueta: '7 años', mujer: 0.66, varon: 0.66 },
  { edad: '8', etiqueta: '8 años', mujer: 0.68, varon: 0.68 },
  { edad: '9', etiqueta: '9 años', mujer: 0.69, varon: 0.69 },
  { edad: '10', etiqueta: '10 años', mujer: 0.7, varon: 0.79 },
  { edad: '11', etiqueta: '11 años', mujer: 0.72, varon: 0.82 },
  { edad: '12', etiqueta: '12 años', mujer: 0.74, varon: 0.85 },
  { edad: '13', etiqueta: '13 años', mujer: 0.76, varon: 0.9 },
  { edad: '14', etiqueta: '14 años', mujer: 0.76, varon: 0.96 },
  { edad: '15', etiqueta: '15 años', mujer: 0.77, varon: 1 },
  { edad: '16', etiqueta: '16 años', mujer: 0.77, varon: 1.03 },
  { edad: '17', etiqueta: '17 años', mujer: 0.77, varon: 1.04 },
  { edad: '18-29', etiqueta: '18 a 29 años', mujer: 0.76, varon: 1.02 },
  { edad: '30-45', etiqueta: '30 a 45 años', mujer: 0.77, varon: 1 },
  { edad: '46-60', etiqueta: '46 a 60 años', mujer: 0.76, varon: 1 },
  { edad: '61-75', etiqueta: '61 a 75 años', mujer: 0.67, varon: 0.83 },
  { edad: 'mas-75', etiqueta: 'Más de 75 años', mujer: 0.63, varon: 0.74 },
]

export const HOGARES_REFERENCIA = [
  {
    id: 'hogar-1',
    nombre: 'Hogar 1',
    integrantes: 3,
    adultosEquivalentes: 2.46,
    descripcion:
      'Hogar de tres integrantes: una mujer de 35 años, su hijo de 18 años y su madre de 61 años.',
    composicion: [
      { sexo: 'mujer', edad: 35, unidades: 0.77 },
      { sexo: 'varon', edad: 18, unidades: 1.02 },
      { sexo: 'mujer', edad: 61, unidades: 0.67 },
    ],
    codigoCba: 'CBA H1',
    codigoCbt: 'CBT H1',
    tipo: 'Hogar 1',
  },
  {
    id: 'hogar-2',
    nombre: 'Hogar 2',
    integrantes: 4,
    adultosEquivalentes: 3.09,
    descripcion:
      'Hogar de cuatro integrantes: un varón de 35 años, una mujer de 31 años, un hijo de 6 años y una hija de 8 años.',
    composicion: [
      { sexo: 'varon', edad: 35, unidades: 1 },
      { sexo: 'mujer', edad: 31, unidades: 0.77 },
      { sexo: 'varon', edad: 6, unidades: 0.64 },
      { sexo: 'mujer', edad: 8, unidades: 0.68 },
    ],
    codigoCba: 'CBA H2',
    codigoCbt: 'CBT H2',
    tipo: 'Hogar 2',
  },
  {
    id: 'hogar-3',
    nombre: 'Hogar 3',
    integrantes: 5,
    adultosEquivalentes: 3.25,
    descripcion:
      'Hogar de cinco integrantes: un varón y una mujer, ambos de 30 años, y tres hijos de 5, 3 y 1 año.',
    composicion: [
      { sexo: 'varon', edad: 30, unidades: 1 },
      { sexo: 'mujer', edad: 30, unidades: 0.77 },
      { sexo: 'varon', edad: 5, unidades: 0.6 },
      { sexo: 'varon', edad: 3, unidades: 0.51 },
      { sexo: 'varon', edad: 1, unidades: 0.37 },
    ],
    codigoCba: 'CBA H3',
    codigoCbt: 'CBT H3',
    tipo: 'Hogar 3',
  },
]

export const TRAMOS_CRIANZA = [
  {
    id: 'menor-1',
    etiqueta: 'Menor de 1 año',
    bienes: 'bys_men1',
    cuidado: 'cuid_men1',
    total: 'tot_men1',
  },
  {
    id: '1-3',
    etiqueta: '1 a 3 años',
    bienes: 'bys_1a3',
    cuidado: 'cuid_1a3',
    total: 'tot_1a3',
  },
  {
    id: '4-5',
    etiqueta: '4 a 5 años',
    bienes: 'bys_4a5',
    cuidado: 'cuid_4a5',
    total: 'tot_4a5',
  },
  {
    id: '6-12',
    etiqueta: '6 a 12 años',
    bienes: 'bys_6a12',
    cuidado: 'cuid_6a12',
    total: 'tot_6a12',
  },
]
