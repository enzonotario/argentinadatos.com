export const FUENTE_EDUCACION =
  'INDEC. Censo Nacional de Población, Hogares y Viviendas 2022. Resultados definitivos. Cuadros de educación.'

export const POBLACION_BASE =
  'Población en viviendas particulares de 5 años y más'

export const POBLACION_BASE_25_MAS =
  'Población en viviendas particulares de 25 años y más'

export const METODOLOGIA_EDUCACION =
  'Base: población en viviendas particulares de 5 años y más. El Cuadro 3 aporta el máximo nivel de quienes asistieron y ya no asisten; EGB se homologa a primario y Polimodal a secundario. Quienes nunca asistieron se suman a sin instrucción. Quienes asisten actualmente se asignan según el nivel al que asisten (Cuadro 2): inicial a sin instrucción; primario a primario incompleto; secundario a secundario incompleto; terciario no universitario a terciario incompleto; universitario de grado a universitario incompleto; posgrado a posgrado incompleto. El total coincide con la población de 5 años y más.'

export const METODOLOGIA_EDUCACION_25_MAS =
  'Base: población en viviendas particulares de 25 años y más. Se suman los grupos quinquenales desde 25-29 hasta 90 y más de los Cuadros 1, 2 y 3 por departamento. INDEC no publica un cuadro de máximo nivel de instrucción (MNI) cruzado por edad y departamento: el Cuadro 3 cubre solo a quienes ya no asisten, el Cuadro 1 a quienes nunca asistieron y el Cuadro 2 al nivel actual de quienes asisten. Por eso se aplica la misma asignación que en la serie de 5 años y más. Las bases REDATAM publicadas en datos.gob.ar son frecuencias univariadas por radio y no permiten cruzar MNI con edad.'

export const URL_PAGINA_CENSO =
  'https://www.indec.gob.ar/indec/web/Nivel4-Tema-2-41-165'

export const URL_BASE_CUADROS = 'https://www.indec.gob.ar/ftp/cuadros/poblacion'

export const URL_CUADRO_NACIONAL_ASISTENCIA = `${URL_BASE_CUADROS}/c2022_tp_educacion_c1.xlsx`

export const URL_CUADRO_NACIONAL_NIVEL_ACTUAL = `${URL_BASE_CUADROS}/c2022_tp_educacion_c2.xlsx`

export const URL_CUADRO_NACIONAL = `${URL_BASE_CUADROS}/c2022_tp_educacion_c3.xlsx`

// Cuadro 3 max-level categories as published, including EGB and Polimodal.
export const CATEGORIAS_NIVEL = [
  { id: 'sin-instruccion', nombre: 'Sin instrucción' },
  { id: 'primario-incompleto', nombre: 'Primario incompleto' },
  { id: 'primario-completo', nombre: 'Primario completo' },
  { id: 'egb-incompleto', nombre: 'EGB incompleto' },
  { id: 'egb-completo', nombre: 'EGB completo' },
  { id: 'secundario-incompleto', nombre: 'Secundario incompleto' },
  { id: 'secundario-completo', nombre: 'Secundario completo' },
  { id: 'polimodal-incompleto', nombre: 'Polimodal incompleto' },
  { id: 'polimodal-completo', nombre: 'Polimodal completo' },
  {
    id: 'terciario-incompleto',
    nombre: 'Terciario no universitario incompleto',
  },
  { id: 'terciario-completo', nombre: 'Terciario no universitario completo' },
  {
    id: 'universitario-incompleto',
    nombre: 'Universitario de grado incompleto',
  },
  { id: 'universitario-completo', nombre: 'Universitario de grado completo' },
  { id: 'posgrado-incompleto', nombre: 'Posgrado incompleto' },
  { id: 'posgrado-completo', nombre: 'Posgrado completo' },
  { id: 'sin-dato', nombre: 'Ignorado' },
]

export const CATEGORIA_NIVEL_IDS = CATEGORIAS_NIVEL.map(
  categoria => categoria.id,
)

export const CATEGORIAS = [
  { id: 'sin-instruccion', nombre: 'Sin instrucción' },
  { id: 'primario-incompleto', nombre: 'Primario incompleto' },
  { id: 'primario-completo', nombre: 'Primario completo' },
  { id: 'secundario-incompleto', nombre: 'Secundario incompleto' },
  { id: 'secundario-completo', nombre: 'Secundario completo' },
  {
    id: 'terciario-incompleto',
    nombre: 'Terciario no universitario incompleto',
  },
  { id: 'terciario-completo', nombre: 'Terciario no universitario completo' },
  {
    id: 'universitario-incompleto',
    nombre: 'Universitario de grado incompleto',
  },
  { id: 'universitario-completo', nombre: 'Universitario de grado completo' },
  { id: 'posgrado-incompleto', nombre: 'Posgrado incompleto' },
  { id: 'posgrado-completo', nombre: 'Posgrado completo' },
  { id: 'sin-dato', nombre: 'Ignorado' },
]

export const CATEGORIA_IDS = CATEGORIAS.map(categoria => categoria.id)

export const JURISDICCIONES = [
  {
    id: '02',
    archivo: 'c2022_caba_educacion_c3_1.xlsx',
  },
  {
    id: '06',
    archivo: 'c2022_bsas_educacion_c3_2.xlsx',
  },
  {
    id: '10',
    archivo: 'c2022_catamarca_educacion_c3_3.xlsx',
  },
  {
    id: '14',
    archivo: 'c2022_cordoba_educacion_c3_6.xlsx',
  },
  {
    id: '18',
    archivo: 'c2022_corrientes_educacion_c3_7.xlsx',
  },
  {
    id: '22',
    archivo: 'c2022_chaco_educacion_c3_4.xlsx',
  },
  {
    id: '26',
    archivo: 'c2022_chubut_educacion_c3_5.xlsx',
  },
  {
    id: '30',
    archivo: 'c2022_entrerios_educacion_c3_8.xlsx',
  },
  {
    id: '34',
    archivo: 'c2022_formosa_educacion_c3_9.xlsx',
  },
  {
    id: '38',
    archivo: 'c2022_jujuy_educacion_c3_10.xlsx',
  },
  {
    id: '42',
    archivo: 'c2022_lapampa_educacion_c3_11.xlsx',
  },
  {
    id: '46',
    archivo: 'c2022_larioja_educacion_c3_12.xlsx',
  },
  {
    id: '50',
    archivo: 'c2022_mendoza_educacion_c3_13.xlsx',
  },
  {
    id: '54',
    archivo: 'c2022_misiones_educacion_c3_14.xlsx',
  },
  {
    id: '58',
    archivo: 'c2022_neuquen_educacion_c3_15.xlsx',
  },
  {
    id: '62',
    archivo: 'c2022_rionegro_educacion_c3_16.xlsx',
  },
  {
    id: '66',
    archivo: 'c2022_salta_educacion_c3_17.xlsx',
  },
  {
    id: '70',
    archivo: 'c2022_sanjuan_educacion_c3_18.xlsx',
  },
  {
    id: '74',
    archivo: 'c2022_sanluis_educacion_c3_19.xlsx',
  },
  {
    id: '78',
    archivo: 'c2022_santacruz_educacion_c3_20.xlsx',
  },
  {
    id: '82',
    archivo: 'c2022_santafe_educacion_c3_21.xlsx',
  },
  {
    id: '86',
    archivo: 'c2022_santiago_educacion_c3_22.xlsx',
  },
  {
    id: '90',
    archivo: 'c2022_tucuman_educacion_c3_24.xlsx',
  },
  {
    id: '94',
    archivo: 'c2022_tdf_educacion_c3_23.xlsx',
  },
]

export function archivoCuadroAsistencia(archivoNivel) {
  return archivoNivel.replace('_educacion_c3_', '_educacion_c1_')
}

export function archivoCuadroNivelActual(archivoNivel) {
  return archivoNivel.replace('_educacion_c3_', '_educacion_c2_')
}

export function urlCuadroJurisdiccion(archivo) {
  return `${URL_BASE_CUADROS}/${archivo}`
}
