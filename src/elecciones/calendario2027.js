import {
  CONSULTADO,
  PROVINCIAS,
  idEleccion,
  provinciaPorSlug,
} from '@/elecciones/catalogo.js'
import { fuente } from '@/elecciones/historicas.js'
import { LEY_ENTRE_RIOS, PASO_2027 } from '@/elecciones/paso2027.js'

const ANIO = 2027

const F = {
  codigo: fuente(
    'Código Electoral Nacional, artículo 53',
    'https://servicios.infoleg.gob.ar/infolegInternet/anexos/15000-19999/19442/texact.htm',
  ),
  balotaje: fuente(
    'El Litoral',
    'https://www.ellitoral.com/politica/paso-calendarioelectoral-javiermilei-desdoblamiento-santacruz-claudiovidal-reformaelectoral-santafe-eleccionesnacionales-debatepresidencial_0_XPZzyGEono.html',
  ),
  paso: fuente(
    'La Nación',
    'https://www.lanacion.com.ar/politica/diputados-el-gobierno-aprobo-en-general-la-reforma-que-suspende-las-paso-y-redefine-las-reglas-nid16122026/',
  ),
  letraP: fuente(
    'Letra P',
    'https://www.letrap.com.ar/politica/elecciones-presidenciales-paso-cierre-listas-el-15-agosto-y-todo-el-cronograma-fecha-fecha-n5429042',
  ),
  neuquen: fuente(
    'Decreto 1860/2026 de Neuquén',
    'https://intranet.jusneuquen.gov.ar/images2/Electoral/CP_14-02-2027/convocatoria/DECTO-2026-1860-E-NEU-GPN.pdf',
  ),
  neuquenCronograma: fuente(
    'Poder Judicial de Neuquén',
    'https://www.jusneuquen.gov.ar/elecciones-2027-se-aprobo-el-cronograma-electoral-para-los-comicios-del-14-de-febrero/',
  ),
  chubut: fuente(
    'Decreto 1872/2026 de Chubut',
    'https://electoralchubut.gob.ar/wp-content/uploads/2026/11/DTO-1872.pdf',
  ),
  chubutCronograma: fuente(
    'Justicia Electoral de Chubut',
    'https://electoralchubut.gob.ar/wp-content/uploads/2026/11/Cronograma-electoral-2027.pdf',
  ),
  misiones: fuente(
    'Canal 12 Misiones',
    'https://www.canal12misiones.com/noticias-de-misiones/politica-politica/elecciones-2027-misiones',
  ),
  santaFe: fuente(
    'Tribunal Electoral de Santa Fe',
    'https://www.santafe.gob.ar/ms/tribunalelectoral/se-publico-el-cronograma-electoral-2027/',
  ),
  santaFeCronograma: fuente(
    'Tribunal Electoral de Santa Fe',
    'https://www.santafe.gob.ar/ms/wp-content/uploads/sites/84/2026/12/cronograma-electoral-2027-3.pdf',
  ),
  tucuman: fuente(
    'Boletín Oficial de Tucumán',
    'https://boletin.tucuman.gov.ar/Aviso/Detalle/620054/2',
  ),
  salta: fuente(
    'Decreto 762/2026 de Salta',
    'https://boletinoficialsalta.gob.ar/instrumento.php?cXdlcnR5dGFibGE9RHw3NjIvMjYmZGF0YT0yMjMwOXF3ZXJ0eQ=%3D',
  ),
  saltaCronograma: fuente(
    'Infobae',
    'https://www.infobae.com/politica/2026/12/07/elecciones-2027-cuando-se-vota-en-salta-y-que-se-elige/',
  ),
  mendoza: fuente(
    'Cámara de Diputados de Mendoza',
    'https://www.hcdmza.gob.ar/site/noticias/68-noticia/10986',
  ),
  catamarca: fuente(
    'Diario Inforama',
    'https://inforama.com.ar/politica/2026/09/11/jalil-confirmo-que-catamarca-votara-junto-con-nacion-en-2027-realizar-dos-elecciones-implica-destinar-mas-fondos/',
  ),
  elDia: fuente(
    'El Día',
    'https://www.eldia.com/politica-y-economia/elecciones-2027-ya-seis-provincias-fijaron-fecha-para-votar-por-su-cuenta-politica-y-economia_1798318987',
  ),
  corrientes: fuente(
    'Infobae',
    'https://www.infobae.com/politica/2026/09/23/el-gobernador-de-corrientes-anticipo-que-desdoblara-las-elecciones-se-votaria-a-mitad-de-2027/',
  ),
  laRioja: fuente(
    'Rioja Virtual',
    'https://riojavirtual.com.ar/casa-de-las-tejas-insiste-en-que-la-rioja-vota-en-octubre-pese-a-caerse-las-paso/',
  ),
  santiago: fuente(
    'Observatorio Electoral Argentino (CIPPEC)',
    'https://oear.cippec.org/provincias/santiago-del-estero/',
  ),
  diarioFederal: fuente(
    'Diario Federal',
    'https://www.diariofederal.com.ar/elecciones-2027/',
  ),
}

const NACIONAL = ['presidente', 'senador-nacional', 'diputado-nacional']
const PROVINCIAL = ['gobernador', 'legisladores-provinciales']
const UNICAMERAL = ['gobernador', 'diputado-provincial']
const BICAMERAL = ['gobernador', 'senador-provincial', 'diputado-provincial']

function eleccion(ambito, tipo, datos) {
  return {
    id: idEleccion(ANIO, ambito, tipo),
    anio: ANIO,
    tipo,
    provincia: ambito === 'nacional' ? null : provinciaPorSlug(ambito),
    fecha: null,
    fechaConfirmada: false,
    estado: 'prevista',
    cargos: ambito === 'nacional' ? NACIONAL : PROVINCIAL,
    simultaneaConNacional: null,
    nota: null,
    ...datos,
  }
}

function convocada(slug, fecha, cargos, origen, nota) {
  return eleccion(slug, 'general', {
    fecha,
    fechaConfirmada: true,
    estado: 'convocada',
    cargos,
    simultaneaConNacional: false,
    nota,
    fuentes: [origen],
  })
}

const DESDOBLA =
  'La provincia prevé votar en una fecha distinta de la nacional, todavía sin definir.'

const DEFINIDAS = [
  eleccion('nacional', 'paso', {
    estado: 'suspendida',
    nota: 'Suspensión de las PASO solo para 2027, sancionada por el Congreso el 16 de diciembre de 2026. Al consultar las fuentes no se pudo confirmar su promulgación ni su número de ley en el Boletín Oficial.',
    fuentes: [F.paso],
  }),
  eleccion('nacional', 'general', {
    fecha: '2027-10-24',
    fechaConfirmada: true,
    nota: 'Fecha fijada por el Código Electoral Nacional (cuarto domingo de octubre). La convocatoria formal todavía no fue publicada.',
    fuentes: [F.codigo],
  }),
  eleccion('nacional', 'balotaje', {
    fecha: '2027-11-21',
    cargos: ['presidente'],
    nota: 'Segunda vuelta eventual: solo se realiza si ninguna fórmula gana en la elección general.',
    fuentes: [F.balotaje],
  }),
  convocada(
    'neuquen',
    '2027-02-14',
    UNICAMERAL,
    F.neuquen,
    'Convocada por el Decreto 1860/2026.',
  ),
  convocada(
    'chubut',
    '2027-03-21',
    UNICAMERAL,
    F.chubut,
    'Convocada por el Decreto 1872/2026.',
  ),
  convocada(
    'misiones',
    '2027-04-04',
    UNICAMERAL,
    F.misiones,
    'Convocada por el Decreto 2611/2026.',
  ),
  eleccion('santa-fe', 'paso', {
    fecha: '2027-04-18',
    fechaConfirmada: true,
    estado: 'convocada',
    cargos: PROVINCIAL,
    simultaneaConNacional: false,
    nota: 'Cronograma del Decreto 2759/2026.',
    fuentes: [F.santaFe],
  }),
  convocada(
    'santa-fe',
    '2027-06-13',
    PROVINCIAL,
    F.santaFe,
    'Cronograma del Decreto 2759/2026.',
  ),
  convocada(
    'tucuman',
    '2027-05-09',
    ['gobernador', 'legisladores-provinciales'],
    F.tucuman,
    'Convocada por los Decretos 1688/14 y 1718/14 de 2026.',
  ),
  convocada(
    'salta',
    '2027-05-16',
    BICAMERAL,
    F.salta,
    'Convocada por el Decreto 762/2026.',
  ),
  eleccion('mendoza', 'general', {
    fecha: '2027-09-05',
    cargos: PROVINCIAL,
    nota: 'La ley provincial que suspende las PASO de 2027 fija esta fecha, pero permite que la provincia vote en simultáneo con la Nación.',
    fuentes: [F.mendoza],
  }),
  eleccion('catamarca', 'general', {
    fecha: '2027-10-24',
    cargos: BICAMERAL,
    simultaneaConNacional: true,
    nota: 'El gobernador anunció que la provincia votará junto con la Nación. Falta la convocatoria oficial.',
    fuentes: [F.catamarca],
  }),
  eleccion('corrientes', 'general', {
    cargos: ['senador-provincial', 'diputado-provincial'],
    simultaneaConNacional: false,
    nota: 'Solo renueva cargos legislativos: eligió gobernador en 2025. El gobernador anticipó que desdoblará la elección.',
    fuentes: [F.corrientes],
  }),
  ...['rio-negro', 'chaco', 'tierra-del-fuego', 'jujuy'].map(slug =>
    eleccion(slug, 'general', {
      simultaneaConNacional: false,
      nota: DESDOBLA,
      fuentes: [F.elDia],
    }),
  ),
  eleccion('entre-rios', 'general', {
    nota: 'La Ley 11.364 dispone que la elección general se celebre el primer domingo de junio de 2027 o en simultáneo con la nacional. La convocatoria debe hacerse al menos 130 días antes y todavía no fue publicada.',
    fuentes: [LEY_ENTRE_RIOS],
  }),
  eleccion('la-rioja', 'general', {
    nota: 'El gobierno provincial expresó su intención de votar en octubre junto con la Nación, sin una definición oficial.',
    fuentes: [F.laRioja],
  }),
]

const SIN_ELECCION = [
  {
    provincia: provinciaPorSlug('santiago-del-estero'),
    motivo:
      'No tiene elección provincial en 2027: eligió gobernador y diputados provinciales en 2025.',
    fuente: F.santiago,
  },
]

const cubiertas = new Set([
  ...DEFINIDAS.filter(item => item.provincia).map(item => item.provincia.id),
  ...SIN_ELECCION.map(item => item.provincia.id),
])

const SIN_FECHA = PROVINCIAS.filter(item => !cubiertas.has(item.id)).map(item =>
  eleccion(item.slug, 'general', {
    nota: 'Sin fecha definida.',
    fuentes: [F.diarioFederal],
  }),
)

const ELECCIONES_BASE = [...DEFINIDAS, ...SIN_FECHA]

// Adds the missing records for suspended or in-force primaries.
const PASO_PENDIENTES = PASO_2027.filter(
  item =>
    ['suspendida', 'vigente'].includes(item.estado) &&
    !ELECCIONES_BASE.some(registro => registro.id === item.eleccionId),
).map(item => {
  const slug = item.provincia?.slug ?? 'nacional'
  const general = ELECCIONES_BASE.find(
    registro => registro.id === idEleccion(ANIO, slug, 'general'),
  )
  return eleccion(slug, 'paso', {
    estado: item.estado === 'suspendida' ? 'suspendida' : 'prevista',
    cargos: general.cargos,
    nota: item.nota,
    fuentes: [item.fuente],
  })
})

function hitos(eleccionId, origen, fechaConfirmada, filas) {
  return filas.map(([fecha, descripcion]) => ({
    eleccionId,
    fecha,
    fechaConfirmada,
    descripcion,
    fuente: origen,
  }))
}

const HITOS = [
  ...hitos('2027-nacional-general', F.letraP, false, [
    ['2027-04-17', 'Cierre del padrón provisorio'],
    ['2027-04-27', 'Publicación del padrón provisorio'],
    ['2027-07-16', 'Plazo para la convocatoria a elecciones generales'],
    [
      '2027-07-26',
      'Plazo para comunicar la simultaneidad de elecciones provinciales',
    ],
    ['2027-08-05', 'Cierre de alianzas'],
    ['2027-08-15', 'Cierre de listas'],
    ['2027-08-22', 'Sorteo de ubicación en la Boleta Única de Papel'],
    ['2027-08-25', 'Inicio de la campaña electoral'],
    ['2027-08-30', 'Exhibición del diseño de la Boleta Única de Papel'],
    ['2027-09-14', 'Publicación del padrón definitivo'],
    ['2027-09-19', 'Inicio de la campaña en medios audiovisuales'],
    ['2027-10-26', 'Inicio del escrutinio definitivo'],
  ]),
  ...hitos('2027-neuquen-general', F.neuquenCronograma, true, [
    ['2026-11-16', 'Publicación del padrón provisorio'],
    ['2026-12-04', 'Cierre de alianzas'],
    ['2026-12-11', 'Cierre de presentación de candidatos'],
    ['2026-12-16', 'Inicio de la campaña electoral'],
    ['2026-12-28', 'Publicación del padrón definitivo'],
  ]),
  ...hitos('2027-chubut-general', F.chubutCronograma, true, [
    ['2026-12-21', 'Cierre de alianzas'],
    ['2027-01-15', 'Cierre de listas'],
    ['2027-02-09', 'Inicio de la campaña electoral'],
    ['2027-02-24', 'Publicación del padrón definitivo'],
  ]),
  ...hitos('2027-misiones-general', F.misiones, true, [
    ['2027-01-04', 'Exhibición del padrón provisorio'],
    ['2027-01-14', 'Cierre de frentes y alianzas'],
    ['2027-02-18', 'Inicio de la campaña electoral'],
    ['2027-02-23', 'Cierre de candidaturas provinciales'],
  ]),
  ...hitos('2027-santa-fe-paso', F.santaFeCronograma, true, [
    ['2026-12-15', 'Cierre de padrones provisorios'],
    ['2027-02-07', 'Cierre de alianzas'],
    ['2027-02-15', 'Presentación de listas ante el Juez Electoral'],
    ['2027-03-19', 'Inicio de la campaña electoral'],
  ]),
  ...hitos('2027-santa-fe-general', F.santaFeCronograma, true, [
    ['2027-05-14', 'Inicio de la campaña electoral'],
  ]),
  ...hitos('2027-tucuman-general', F.tucuman, true, [
    ['2027-02-03', 'Exhibición de los padrones provisorios'],
    ['2027-03-01', 'Cierre de frentes y alianzas'],
    ['2027-03-18', 'Exhibición de los padrones definitivos'],
    ['2027-04-09', 'Cierre de listas e inicio de la campaña electoral'],
  ]),
  ...hitos('2027-salta-general', F.saltaCronograma, true, [
    ['2027-02-25', 'Publicación de los padrones provisorios'],
    ['2027-04-16', 'Publicación del padrón definitivo'],
  ]),
]

export const CALENDARIO_2027 = {
  anio: ANIO,
  actualizado: CONSULTADO,
  nota: 'Los hitos nacionales son tentativos hasta que la Cámara Nacional Electoral publique el cronograma oficial.',
  elecciones: [...ELECCIONES_BASE, ...PASO_PENDIENTES],
  hitos: HITOS,
  sinEleccionProvincial: SIN_ELECCION,
  paso: PASO_2027,
}
