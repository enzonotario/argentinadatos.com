export const FUENTE_TRABAJO =
  'INDEC. Censo Nacional de Población, Hogares y Viviendas 2022. Resultados definitivos. Cuadros de características económicas de la población, de cobertura de salud y de previsión social.'

export const METODOLOGIA_TRABAJO =
  'actividad cubre a la población de 14 años y más en viviendas particulares (Cuadro 1 de características económicas): ocupados, desocupados e inactivos (población no económicamente activa). base es esa población de 14 años y más. prevision cubre a la población total en viviendas particulares (Cuadro 3 de previsión social): perciben es quienes perciben jubilación o pensión y noPerciben quienes no perciben. INDEC no publica un cuadro de percepción de jubilación o pensión cruzado por edad y departamento; el Cuadro 4 desagrega por grupos quinquenales solo a nivel de jurisdicción. Por eso la base de prevision es la población total en viviendas particulares, no la de 65 años y más. No hay categoría ignorado en esos cuadros. salud cubre a la población total en viviendas particulares (Cuadro 1 de salud): obraSocialPrepaga incluye PAMI, programasEstatales son programas o planes estatales de salud y sinCobertura es quienes no tienen obra social, prepaga ni plan estatal. Las tres categorías de salud son mutuamente excluyentes. En todos los cuadros se excluye a las personas en situación de calle. Los conteos son personas. INDEC no desagrega en estos cuadros la unidad combinada de Antártida Argentina e Islas del Atlántico Sur (94028) ni Islas del Atlántico Sur (94021): 94028 se publica con indicadores en null y 94021 no aparece. El Cuadro 1 nacional de salud invierte los códigos 90 y 94 de Tucumán y Tierra del Fuego; las jurisdicciones se identifican por nombre. Los totales provinciales y el nacional coinciden con la suma departamental de los departamentos con dato.'

export const URL_PAGINA_CENSO =
  'https://www.indec.gob.ar/indec/web/Nivel4-Tema-2-41-165'

export const URL_BASE_CUADROS = 'https://www.indec.gob.ar/ftp/cuadros/poblacion'

export const CAMPOS_ACTIVIDAD = ['base', 'ocupados', 'desocupados', 'inactivos']

export const CAMPOS_PREVISION = ['base', 'perciben', 'noPerciben']

export const CAMPOS_SALUD = [
  'base',
  'obraSocialPrepaga',
  'programasEstatales',
  'sinCobertura',
]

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

export function archivoCuadroNacionalActividad() {
  return 'c2022_tp_actividad_economica_c1.xlsx'
}

export function archivoCuadroJurisdiccionActividad(jurisdiccion) {
  return `c2022_${jurisdiccion.slug}_actividad_economica_c1_${jurisdiccion.numero}.xlsx`
}

export function archivoCuadroNacionalSalud() {
  return 'c2022_tp_salud_c1.xlsx'
}

export function archivoCuadroJurisdiccionSalud(jurisdiccion) {
  return `c2022_${jurisdiccion.slug}_salud_c1_${jurisdiccion.numero}.xlsx`
}

export function archivoCuadroNacionalPrevision() {
  return 'c2022_tp_prevision_c3.xlsx'
}

export function archivoCuadroJurisdiccionPrevision(jurisdiccion) {
  return `c2022_${jurisdiccion.slug}_prevision_c3_${jurisdiccion.numero}.xlsx`
}

export function urlCuadro(archivo) {
  return `${URL_BASE_CUADROS}/${archivo}`
}
