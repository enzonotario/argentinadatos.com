export const FUENTE_POBLACION =
  'INDEC. Censo Nacional de Población, Hogares y Viviendas 2022. Resultados definitivos. Cuadros de estructura por sexo y edad de la población y de viviendas. Población 2010: Censo 2010, resultados definitivos, republicados en el Cuadro 1 del Censo 2022.'

export const METODOLOGIA_POBLACION =
  'poblacion es el total censado en 2022 e incluye a las personas en viviendas particulares, en viviendas colectivas y en situación de calle, según el Cuadro 1. varones y mujeres corresponden al sexo registrado al nacer del Cuadro 3; la categoría X se redistribuye entre ambas. Los grupos de edad salen del Cuadro 5: población de 0 a 14, de 15 a 64 y de 65 años y más. El Cuadro 5 cubre viviendas particulares y colectivas y excluye a las personas en situación de calle, por eso la suma de los tres grupos puede ser menor que poblacion. superficieKm2 y densidad (habitantes por km2) son las publicadas en el Cuadro 2. viviendas es el total de viviendas del Cuadro 1 de viviendas. poblacion2010 toma la población 2010 publicada en el Cuadro 1 del Censo 2022, que republica el Censo 2010. Queda en null cuando el departamento no es comparable: Lezama (06466) y Tolhuin (94011) no existían como departamentos en 2010, y Chascomús (06218) y Río Grande (94008) incluían en 2010 el territorio que luego formó esos departamentos. INDEC no desagrega en 2022 Islas del Atlántico Sur (94021) y Antártida Argentina (94028): publica una unidad combinada con código 94028, porque el Censo 2022 no pudo realizarse en las Islas del Atlántico Sur. Esa unidad se publica con id 94028 y 94021 no aparece. La densidad de 94028 queda en null porque INDEC publica ///. poblacion2010 de 94028 conserva el valor publicado en esa fila. Los totales provinciales y el nacional coinciden con la suma departamental de poblacion y de los grupos de edad.'

export const URL_PAGINA_CENSO =
  'https://www.indec.gob.ar/indec/web/Nivel4-Tema-2-41-165'

export const URL_BASE_CUADROS = 'https://www.indec.gob.ar/ftp/cuadros/poblacion'

export const CAMPOS_NUMERICOS = [
  'poblacion',
  'poblacion2010',
  'varones',
  'mujeres',
  'poblacion0a14',
  'poblacion15a64',
  'poblacion65ymas',
  'superficieKm2',
  'densidad',
  'viviendas',
]

export const CAMPOS_SUMA = [
  'poblacion',
  'varones',
  'mujeres',
  'poblacion0a14',
  'poblacion15a64',
  'poblacion65ymas',
  'viviendas',
]

// 2010 published figures that cannot be compared with the 2022 department.
export const POBLACION_2010_NO_COMPARABLE = {
  '06218':
    'Chascomús: el Censo 2010 incluye el territorio que luego formó Lezama.',
  '06466':
    'Lezama: en el Censo 2010 la población se computó dentro de Chascomús.',
  94008:
    'Río Grande: el Censo 2010 incluye el territorio que en 2017 formó Tolhuin.',
  94011:
    'Tolhuin: el departamento se crea en 2017; en 2010 formaba parte de Río Grande.',
}

export const JURISDICCIONES = [
  { id: '02', slug: 'caba', numero: 1 },
  { id: '06', slug: 'bsas', numero: 2 },
  { id: '10', slug: 'catamarca', numero: 3 },
  { id: '22', slug: 'chaco', numero: 4 },
  { id: '26', slug: 'chubut', numero: 5 },
  { id: '14', slug: 'cordoba', numero: 6 },
  { id: '18', slug: 'corrientes', numero: 7 },
  { id: '30', slug: 'entrerios', numero: 8 },
  { id: '34', slug: 'formosa', numero: 9 },
  { id: '38', slug: 'jujuy', numero: 10 },
  { id: '42', slug: 'lapampa', numero: 11 },
  { id: '46', slug: 'larioja', numero: 12 },
  { id: '50', slug: 'mendoza', numero: 13 },
  { id: '54', slug: 'misiones', numero: 14 },
  { id: '58', slug: 'neuquen', numero: 15 },
  { id: '62', slug: 'rionegro', numero: 16 },
  { id: '66', slug: 'salta', numero: 17 },
  { id: '70', slug: 'sanjuan', numero: 18 },
  { id: '74', slug: 'sanluis', numero: 19 },
  { id: '78', slug: 'santacruz', numero: 20 },
  { id: '82', slug: 'santafe', numero: 21 },
  { id: '86', slug: 'santiago', numero: 22 },
  { id: '94', slug: 'tdf', numero: 23 },
  { id: '90', slug: 'tucuman', numero: 24 },
]

export function archivoCuadroNacionalEst(cuadro) {
  return `c2022_tp_est_c${cuadro}.xlsx`
}

export function archivoCuadroJurisdiccionEst(jurisdiccion, cuadro) {
  return `c2022_${jurisdiccion.slug}_est_c${cuadro}_${jurisdiccion.numero}.xlsx`
}

export function archivoCuadroNacionalVivienda() {
  return 'c2022_tp_vivienda_c1.xlsx'
}

export function archivoCuadroJurisdiccionVivienda(jurisdiccion) {
  return `c2022_${jurisdiccion.slug}_vivienda_c1_${jurisdiccion.numero}.xlsx`
}

export function urlCuadro(archivo) {
  return `${URL_BASE_CUADROS}/${archivo}`
}
