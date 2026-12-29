import {
  CONSULTADO,
  PAGINA_DINE,
  PAGINA_RESULTADOS_2025,
  URL_BASE_DINE,
  URL_RESULTADOS_2025,
  idEleccion,
  provinciaPorSlug,
} from '@/elecciones/catalogo.js'

export function fuente(nombre, url, consultado = CONSULTADO) {
  return { nombre, url, consultado }
}

const CNE = 'https://www.electoral.gob.ar/nuevo/paginas/pdf'

const FECHAS = {
  2011: fuente(
    'Dirección Nacional Electoral',
    `${PAGINA_DINE}/elecciones-2011`,
  ),
  2013: fuente(
    'Dirección Nacional Electoral',
    `${PAGINA_DINE}/elecciones-2013`,
  ),
  2015: fuente(
    'Dirección Nacional Electoral',
    `${PAGINA_DINE}/elecciones-2015`,
  ),
  2017: fuente('Cámara Nacional Electoral', `${CNE}/2017%20-%20Cronograma.pdf`),
  2019: fuente(
    'Decreto 343/2019',
    'https://www.argentina.gob.ar/normativa/nacional/norma-322972/texto',
  ),
  2021: fuente(
    'Cámara Nacional Electoral',
    `${CNE}/Cronograma%20electoral%20actualizado%20(Ac%2059-21).pdf`,
  ),
  2023: fuente(
    'Cámara Nacional Electoral',
    `${CNE}/Cronograma%202023%20(incluye%202da%20vuelta).pdf`,
  ),
  2025: fuente(
    'Cámara Nacional Electoral',
    `${CNE}/Cronograma%20electoral%202025.pdf`,
  ),
}

const PRESIDENCIAL = ['presidente', 'senador-nacional', 'diputado-nacional']
const LEGISLATIVA = ['senador-nacional', 'diputado-nacional']
const SIMULTANEAS_2019 = ['caba', 'buenos-aires', 'catamarca']

function archivo(fecha, tipo, nombre, cargos, gobernaciones = [], extra = {}) {
  const anio = Number(fecha.slice(0, 4))
  return {
    id: idEleccion(anio, 'nacional', tipo),
    anio,
    tipo,
    fecha,
    cargos,
    recuento: 'provisorio',
    archivo: nombre.split('/').pop(),
    url: `${URL_BASE_DINE}/${nombre}`,
    pagina: `${PAGINA_DINE}/elecciones-${anio}`,
    gobernaciones,
    ...extra,
  }
}

export const NO_DISPONIBLE =
  'El archivo oficial de resultados provisorios enlazado por la Dirección Nacional Electoral no estaba disponible al consultar la fuente.'

export const FUENTES_RESULTADOS = [
  archivo('2011-08-14', 'paso', '2011-provisorios_paso.zip', PRESIDENCIAL, [
    'buenos-aires',
    'san-juan',
  ]),
  archivo(
    '2011-10-23',
    'general',
    '2011-provisorios_generales.zip',
    PRESIDENCIAL,
    [
      'buenos-aires',
      'entre-rios',
      'jujuy',
      'san-juan',
      'san-luis',
      'santa-cruz',
    ],
  ),
  archivo('2013-08-11', 'paso', '2013-provisorios_paso.zip', LEGISLATIVA),
  archivo(
    '2013-10-27',
    'general',
    '2013-provisorios_generales.zip',
    LEGISLATIVA,
  ),
  archivo(
    '2015-08-09',
    'paso',
    'dine-resultados/2015-PROVISORIOS_PASO.zip',
    PRESIDENCIAL,
    [],
    { nota: NO_DISPONIBLE },
  ),
  archivo(
    '2015-10-25',
    'general',
    '2015-provisorios_generales.zip',
    PRESIDENCIAL,
    [
      'buenos-aires',
      'catamarca',
      'chubut',
      'entre-rios',
      'jujuy',
      'misiones',
      'san-juan',
      'san-luis',
      'santa-cruz',
    ],
  ),
  archivo('2015-11-22', 'balotaje', '2015-provisorios_ballotage.zip', [
    'presidente',
  ]),
  archivo('2017-08-13', 'paso', '2017-provisorios_paso.zip', LEGISLATIVA, [], {
    // This file leaves mesa_tipo empty. Buenos Aires mesas numbered from 9000
    // are the foreign mesas that the 2017 general file labels EXTRANJERO.
    mesasSinTipo: { distritoExtranjeros: 2, desdeMesa: 9000 },
  }),
  archivo(
    '2017-10-22',
    'general',
    '2017-provisorios_generales.zip',
    LEGISLATIVA,
  ),
  archivo(
    '2019-08-11',
    'paso',
    '2019-provisorios_paso.zip',
    PRESIDENCIAL,
    SIMULTANEAS_2019,
  ),
  archivo(
    '2019-10-27',
    'general',
    '2019-provisorios_generales.zip',
    PRESIDENCIAL,
    SIMULTANEAS_2019,
  ),
  archivo('2021-09-12', 'paso', '2021-provisorios_paso.zip', LEGISLATIVA),
  archivo(
    '2021-11-14',
    'general',
    '2021-provisorios_generales.zip',
    LEGISLATIVA,
    ['santiago-del-estero'],
  ),
  archivo(
    '2023-08-13',
    'paso',
    'dine-resultados/2023-PROVISORIOS_PASO.zip',
    PRESIDENCIAL,
    [],
    { nota: NO_DISPONIBLE },
  ),
  archivo(
    '2023-10-22',
    'general',
    '2023_generales_1.zip',
    PRESIDENCIAL,
    SIMULTANEAS_2019,
  ),
  archivo('2023-11-19', 'balotaje', '2023_segundavuelta.zip', ['presidente']),
  archivo(
    '2025-10-26',
    'general',
    'elecciones_legislativas_2025.zip',
    LEGISLATIVA,
    [],
    {
      url: URL_RESULTADOS_2025,
      pagina: PAGINA_RESULTADOS_2025,
      nota: 'En 2025 no hubo elecciones PASO nacionales: la Ley 27.783 las suspendió para ese año.',
      fuenteExtra: fuente(
        'Ley 27.783',
        'https://www.boletinoficial.gob.ar/detalleAviso/primera/322209/20250307',
      ),
    },
  ),
]

export function eleccionesHistoricas() {
  return FUENTES_RESULTADOS.flatMap(item => {
    const base = {
      anio: item.anio,
      tipo: item.tipo,
      fecha: item.fecha,
      fechaConfirmada: true,
      estado: 'realizada',
    }
    const pagina = fuente('Dirección Nacional Electoral', item.pagina)
    const fuentes = [FECHAS[item.anio]]
    if (pagina.url !== fuentes[0].url) fuentes.push(pagina)
    if (item.fuenteExtra) fuentes.push(item.fuenteExtra)

    return [
      {
        ...base,
        id: item.id,
        provincia: null,
        cargos: item.cargos,
        simultaneaConNacional: null,
        nota: item.nota ?? null,
        fuentes,
      },
      ...item.gobernaciones.map(slug => ({
        ...base,
        id: idEleccion(item.anio, slug, item.tipo),
        provincia: provinciaPorSlug(slug),
        cargos: ['gobernador'],
        simultaneaConNacional: true,
        nota: 'Elección provincial simultánea incluida en el archivo de resultados nacionales de la Dirección Nacional Electoral.',
        fuentes,
      })),
    ]
  })
}
