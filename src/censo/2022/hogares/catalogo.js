export const FUENTE_SERVICIOS =
  'INDEC. Censo Nacional de Población, Hogares y Viviendas 2022. Resultados definitivos. Cuadros de condiciones habitacionales de los hogares.'

export const BASE_HOGARES =
  'Hogares en viviendas particulares. Se excluye a las personas en situación de calle.'

export const METODOLOGIA_SERVICIOS =
  'Base: hogares en viviendas particulares. agua-red: procedencia del agua por red pública (agua corriente), dentro o fuera de la vivienda (Cuadro 2). cloacas: desagüe del inodoro a red pública (Cuadro 3). gas-red: combustible usado principalmente para cocinar gas de red (Cuadro 4). internet: hogares con internet en la vivienda (Cuadro 7). computadora: hogares con computadora, tablet u otro dispositivo similar, con o sin internet (Cuadro 7). Los conteos son hogares. Cuando INDEC publica /// por secreto estadístico en un único departamento, el valor se recupera como la diferencia entre el total jurisdiccional y la suma de los demás departamentos. Los totales provinciales coinciden con la suma departamental.'

export const URL_PAGINA_CENSO =
  'https://www.indec.gob.ar/indec/web/Nivel4-Tema-2-41-165'

export const URL_BASE_CUADROS = 'https://www.indec.gob.ar/ftp/cuadros/poblacion'

export const INDICADORES = [
  {
    id: 'agua-red',
    nombre: 'Agua de red',
    descripcion:
      'Hogares con agua para beber y cocinar proveniente de red pública (agua corriente).',
  },
  {
    id: 'cloacas',
    nombre: 'Cloacas',
    descripcion: 'Hogares cuyo desagüe del inodoro es a red pública (cloaca).',
  },
  {
    id: 'gas-red',
    nombre: 'Gas de red',
    descripcion: 'Hogares que usan principalmente gas de red para cocinar.',
  },
  {
    id: 'internet',
    nombre: 'Internet',
    descripcion: 'Hogares con internet en la vivienda.',
  },
  {
    id: 'computadora',
    nombre: 'Computadora',
    descripcion: 'Hogares con computadora, tablet u otro dispositivo similar.',
  },
]

export const INDICADOR_IDS = INDICADORES.map(indicador => indicador.id)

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

export function archivoCuadroNacional(cuadro) {
  return `c2022_tp_hogares_c${cuadro}.xlsx`
}

export function archivoCuadroJurisdiccion(jurisdiccion, cuadro) {
  return `c2022_${jurisdiccion.slug}_hogares_c${cuadro}_${jurisdiccion.numero}.xlsx`
}

export function urlCuadro(archivo) {
  return `${URL_BASE_CUADROS}/${archivo}`
}
