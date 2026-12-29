import {
  PROVINCIAS,
  idEleccion,
  provinciaPorSlug,
} from '@/elecciones/catalogo.js'
import { fuente } from '@/elecciones/historicas.js'

const ANIO = 2027

// Statuses that have a matching election record in the registry.
const CON_ELECCION = ['convocada', 'vigente', 'suspendida']

export const LEY_ENTRE_RIOS = fuente(
  'Tribunal Electoral de Entre Ríos',
  'https://tribunalelectoraler.gob.ar/userfiles/files/otros_archivos/LEY-N-11364.pdf',
)

const NACIONAL = [
  'suspendida',
  'Suspensión de las PASO solo para 2027, sancionada por el Congreso el 16 de diciembre de 2026. Al consultar las fuentes no se pudo confirmar su promulgación ni su número de ley en el Boletín Oficial.',
  fuente(
    'Cámara de Diputados de la Nación',
    'https://www.hcdn.gob.ar/prensa/noticia/DIPUTADOS-CONVIRTIO-EN-LEY-LA-REFORMA-ELECTORAL-INTEGRAL-Y-APROBO-LA-LEY-DE-DEFENSA-DE-LA-SOBERANIA-NACIONAL/',
  ),
]

const PROVINCIALES = {
  caba: [
    'vigente',
    'El Código Electoral de la Ciudad (Ley 6.031, artículos 7, 57 y 68) prevé PASO para Jefatura de Gobierno, Legislatura y Juntas Comunales. La Ley 6.807 las suspendió solo para 2025. Todavía no tienen fecha.',
    fuente(
      'Boletín Oficial de la Ciudad de Buenos Aires',
      'https://boletinoficial.buenosaires.gob.ar/normativaba/norma/442076',
    ),
  ],
  'buenos-aires': [
    'vigente',
    'La Ley 14.086 prevé PASO provinciales. La Ley 15.522 las suspendió solo para 2025. Todavía no tienen fecha: el Poder Ejecutivo debe convocarlas entre 120 y 150 días antes de su realización.',
    fuente(
      'Sistema de Información Normativa de Buenos Aires',
      'https://normas.gba.gob.ar/documentos/xkDZgUAB.html',
    ),
  ],
  catamarca: [
    'vigente',
    'La Ley 5.437 (artículo 13) prevé PASO provinciales. El Poder Ejecutivo envió a la Legislatura un proyecto para suspenderlas en 2027 que, al consultar las fuentes, no había sido sancionado. Todavía no tienen fecha.',
    fuente(
      'Digesto Legislativo de Catamarca',
      'https://digesto.catamarca.gob.ar/ley/ley_detail/39',
    ),
  ],
  cordoba: [
    'sin-paso',
    'No tiene un régimen de PASO aplicable. La Ley 9.572 menciona internas abiertas, simultáneas y obligatorias (artículo 58), pero remite su regulación a una ley especial (artículo 59) que no fue sancionada. Cada partido define sus candidaturas según su carta orgánica.',
    fuente(
      'Sistema Argentino de Información Jurídica',
      'https://www.argentina.gob.ar/normativa/provincial/ley-9572-123456789-0abc-defg-275-9000ovorpyel/actualizacion',
    ),
  ],
  corrientes: [
    'sin-paso',
    'No tiene PASO provinciales. Las candidaturas se definen mediante elecciones internas partidarias regidas por la carta orgánica de cada partido (Ley 3.767, artículos 36 y 37).',
    fuente(
      'Cámara de Diputados de Corrientes',
      'https://hcdcorrientes.gov.ar/digesto/legislacion/textos-actualizados/Ley3767.pdf',
    ),
  ],
  chaco: [
    'suspendida',
    'La Ley 4.262-Q, publicada en el Boletín Oficial el 14 de septiembre de 2026, suspende por un año el régimen de PASO de la Ley 2.073-Q para los procesos electorales que se convoquen durante ese período.',
    fuente(
      'Boletín Oficial del Chaco',
      'https://chaco.gob.ar/uploads/boletines/14-09-26-11436-6aad1447a3728935308207.pdf',
    ),
  ],
  chubut: [
    'sin-paso',
    'Las PASO provinciales fueron derogadas en 2022 por la Ley XII N.º 19. Cada agrupación define su sistema de nominación en su carta orgánica (Ley XII N.º 23, artículo 66).',
    fuente(
      'Justicia Electoral de Chubut',
      'https://electoralchubut.gob.ar/wp-content/uploads/2025/08/Ley-XII-23.pdf',
    ),
  ],
  'entre-rios': [
    'suspendida',
    'La Ley 11.364 suspende las PASO del Código Electoral provincial (Ley 11.190) exclusivamente para el proceso electoral de 2027.',
    LEY_ENTRE_RIOS,
  ],
  formosa: [
    'sin-paso',
    'No tiene PASO provinciales. Las internas partidarias se rigen por la carta orgánica de cada partido y la Ley 1.272. Para diputados provinciales y cargos municipales rige el sistema de lemas y sublemas de la Ley 653.',
    fuente(
      'Tribunal Electoral de Formosa',
      'https://archivostep.jusformosa.gob.ar/archivos/archivo_1797601936.pdf',
    ),
  ],
  jujuy: [
    'sin-paso',
    'No tiene PASO provinciales. La Ley 5.547 derogó en 2007 el régimen de internas abiertas y simultáneas de la Ley 5.456. Cada partido define sus candidaturas según su carta orgánica.',
    fuente(
      'Boletín Oficial de Jujuy',
      'https://boletinoficial.jujuy.gob.ar/?p=58506',
    ),
  ],
  'la-pampa': [
    'vigente',
    'Tiene un régimen propio de Elecciones Internas Abiertas, Obligatorias y Simultáneas (Ley 2.042), obligatorio para partidos y alianzas. Se realizan en una única jornada, entre 90 y 120 días antes de la elección general. Los afiliados solo votan en su partido y los independientes pueden elegir entre las fuerzas participantes. Si una fuerza tiene una sola lista, se proclama sin votar (Decreto 859/2003). Todavía no tienen fecha.',
    fuente(
      'Sistema Argentino de Información Jurídica',
      'https://www.argentina.gob.ar/normativa/provincial/ley-2042-123456789-0abc-defg-240-2001lvorpyel/actualizacion',
    ),
  ],
  'la-rioja': [
    'sin-paso',
    'No tiene PASO provinciales. Las elecciones internas partidarias se rigen por la carta orgánica de cada partido (Ley 4.887, artículo 32).',
    fuente(
      'Sistema Argentino de Información Jurídica',
      'https://www.argentina.gob.ar/normativa/provincial/ley-4887-123456789-0abc-defg-788-4000fvorpyel/actualizacion',
    ),
  ],
  mendoza: [
    'suspendida',
    'La Legislatura sancionó el 23 de diciembre de 2026 la suspensión durante 2027 de las PASO previstas en la Ley 8.619. Al consultar las fuentes no se pudo confirmar su promulgación ni su número de ley en el Boletín Oficial.',
    fuente(
      'Cámara de Diputados de Mendoza',
      'https://www.hcdmza.gob.ar/site/noticias/68-noticia/10986',
    ),
  ],
  misiones: [
    'sin-paso',
    'No tiene PASO provinciales. Cada partido fija la fecha de su elección interna, al menos 50 días antes de la general, y el voto en esa interna es voluntario (Ley XI N.º 6, artículos 14, 63 y 68).',
    fuente(
      'Tribunal Electoral de Misiones',
      'https://www.electoralmisiones.gov.ar/wp-content/uploads/2021/01/LeyXI-N6TextoDefinitivo2020.pdf',
    ),
  ],
  neuquen: [
    'sin-paso',
    'El Código Electoral provincial (Ley 3.053) no prevé PASO. Cada partido define sus candidaturas según su carta orgánica.',
    fuente(
      'Legislatura de Neuquén',
      'https://www.legislaturaneuquen.gob.ar/svrfiles/Neuleg/normaslegales/pdf/LEY3053.pdf',
    ),
  ],
  'rio-negro': [
    'sin-paso',
    'Las PASO provinciales de la Ley 4.988 fueron derogadas en 2018 por la Ley 5.338.',
    fuente(
      'Boletín Oficial de Río Negro',
      'https://rionegro.gov.ar/download/boletin/5734%20suplemento.pdf',
    ),
  ],
  salta: [
    'sin-paso',
    'Las PASO provinciales de la Ley 7.697 fueron derogadas en 2024 por la Ley 8.463.',
    fuente(
      'Cámara de Diputados de Salta',
      'https://www.diputadosalta.gob.ar/digesto_leyes/9136/download_file',
    ),
  ],
  'san-juan': [
    'sin-paso',
    'Las PASO provinciales fueron eliminadas en 2021. El nuevo Código Electoral, sancionado el 17 de diciembre de 2026, establece el sistema ELIGE: cada agrupación organiza y financia su propia interna, abierta o cerrada.',
    fuente(
      'Cámara de Diputados de San Juan',
      'https://diputadossanjuan.gob.ar/cuerpo-legislativo/sesiones/773-sesiones-periodo-2026/12920-san-juan-tiene-nuevo-codigo-electoral-provincial',
    ),
  ],
  'san-luis': [
    'sin-paso',
    'Las PASO provinciales fueron derogadas en 2022 por la Ley XI-1086-2022. La Ley XI-1149-2024 derogó luego el sistema de lemas y deja las internas partidarias a cargo de la carta orgánica de cada partido.',
    fuente(
      'Boletín Oficial de San Luis',
      'https://boletinoficial.sanluis.gov.ar/Boletins/VerBoletin/15868',
    ),
  ],
  'santa-cruz': [
    'sin-paso',
    'El Decreto 1.309/2026 vetó los artículos sobre PASO del nuevo Código Electoral (Ley 4.044), publicado el 22 de diciembre de 2026. Según ese decreto, el nuevo código desplaza la adhesión genérica a la ley nacional de primarias prevista en la Ley 3.858. Las candidaturas se definen en internas partidarias. La Cámara de Diputados conserva la facultad de insistir en los artículos vetados.',
    fuente(
      'Boletín Oficial de Santa Cruz',
      'https://boletinoficial.santacruz.gob.ar/legislacion/leyes/63792',
    ),
  ],
  'santa-fe': [
    'convocada',
    'Las PASO provinciales se realizan el 18 de abril de 2027, según el cronograma del Decreto 2759/2026.',
    fuente(
      'Tribunal Electoral de Santa Fe',
      'https://www.santafe.gob.ar/ms/tribunalelectoral/se-publico-el-cronograma-electoral-2027/',
    ),
  ],
  'santiago-del-estero': [
    'sin-paso',
    'El Código Electoral provincial (Ley 6.908) no prevé PASO. La provincia no tiene elección provincial en 2027.',
    fuente(
      'Cámara Nacional Electoral',
      'https://www.electoral.gov.ar/nuevo/paginas/pdf/SANTIAGO%20DEL%20ESTERO%20-%20Ley%206908.pdf',
    ),
  ],
  tucuman: [
    'sin-paso',
    'No tiene PASO provinciales. El calendario electoral de 2027 prevé elecciones internas cerradas de cada agrupación (Ley 5.454, artículo 39).',
    fuente(
      'Boletín Oficial de Tucumán',
      'https://boletin.tucuman.gov.ar/Aviso/Detalle/620054/2',
    ),
  ],
  'tierra-del-fuego': [
    'sin-paso',
    'No tiene PASO provinciales. Las candidaturas se eligen en internas partidarias con el voto de los afiliados, según la carta orgánica de cada partido (Ley 470, artículo 36).',
    fuente(
      'Argentina.gob.ar',
      'https://www.argentina.gob.ar/sites/default/files/03-ley470_tierra_del_fuego.pdf',
    ),
  ],
}

function entrada(slug, [estado, nota, origen]) {
  const nacional = slug === 'nacional'
  return {
    ambito: nacional ? 'nacional' : 'provincial',
    provincia: nacional ? null : provinciaPorSlug(slug),
    estado,
    eleccionId: CON_ELECCION.includes(estado)
      ? idEleccion(ANIO, slug, 'paso')
      : null,
    nota,
    fuente: origen,
  }
}

export const PASO_2027 = [
  entrada('nacional', NACIONAL),
  ...PROVINCIAS.map(({ slug }) => entrada(slug, PROVINCIALES[slug])),
]
