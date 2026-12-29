import {
  LICENCIA_DINE,
  URL_BASE_DINE,
  idEleccion,
  provinciaPorSlug,
} from '@/elecciones/catalogo.js'
import {
  DEPARTAMENTOS_ENTRE_RIOS,
  DEPARTAMENTOS_MENDOZA,
  DEPARTAMENTOS_SANTA_FE,
} from '@/elecciones/departamentos2023.js'
import { fuente } from '@/elecciones/historicas.js'

// Hand-checked figures for the 2023 governor elections missing from the
// national DINE file. Values are kept as printed by each source unless a
// correction is noted; omitted fields are published as null.

const ANIO = 2023

export const CALENDARIO_2023 = fuente(
  'Observatorio Político Electoral',
  'https://www.argentina.gob.ar/interior/observatorioelectoral/calendario-electoral-provincial-2023',
)

const dine = archivo =>
  fuente('Observatorio Político Electoral', `${URL_BASE_DINE}/2023/${archivo}`)

// [nombre, candidato, votos, porcentaje impreso, extra]
const a = (nombre, candidato, votos, impreso = null, extra = {}) => ({
  nombre,
  candidato,
  votos,
  impreso,
  ...extra,
})

// [nombre, votos, porcentaje impreso, candidato]
const l = (nombre, votos, impreso = null, candidato = null) => ({
  nombre,
  votos,
  impreso,
  candidato,
})

// A lema groups sublemas with different candidates; the lema is represented
// by the candidate of its most voted sublema.
function lema(nombre, votos, impreso, listas, extra = {}) {
  const principal = [...listas].sort((x, y) => y.votos - x.votos)[0]
  return a(nombre, principal.candidato, votos, impreso, { listas, ...extra })
}

// Neuquén only prints candidate totals and the parties backing each one.
function candidatura(candidato, votos, impreso, listas) {
  if (listas.length === 1) return a(listas[0].nombre, candidato, votos, impreso)
  return a(candidato, candidato, votos, impreso, { listas })
}

const DINE = { licencia: LICENCIA_DINE }

const NOTA_LEMAS =
  'Elección con sistema de lemas: cada agrupación es un lema, sus sublemas se detallan en listas y el candidato de la agrupación es el del sublema más votado.'

const ELECCIONES = [
  {
    ...DINE,
    slug: 'neuquen',
    fecha: '2023-04-16',
    recuento: 'definitivo',
    fuente: dine('06/neuquen_2023_-_elecciones_provinciales_0.pdf'),
    nota: 'Cuando varias listas respaldan a un mismo candidato, la agrupación lleva el nombre del candidato y las listas se detallan por separado. Los porcentajes impresos en la fuente se calcularon sobre el total de votos; aquí se recalculan sobre los votos positivos.',
    baseImpresa: 'votos-totales',
    area: {
      electores: 546166,
      votantes: 416166,
      participacion: 76.2,
      votosEnBlanco: 14736,
      votosNulos: 415,
    },
    agrupaciones: [
      candidatura('Rolando Figueroa', 148136, 35.6, [
        l('Partido Socialista', 9490, 2.28),
        l('Nuevo Compromiso Neuquino', 14604, 3.51),
        l('Arriba Neuquen', 16006, 3.85),
        l('PRO', 17235, 4.14),
        l('Desarrollo Ciudadano', 17230, 4.14),
        l('Comunidad', 36583, 8.79),
        l('Avanzar Neuquén', 16520, 3.97),
        l('Frente Grande', 12548, 3.02),
        l('Frente Social por la Dignidad', 7920, 1.9),
      ]),
      candidatura('Marcos Koopmann', 137965, 33.15, [
        l('MPN', 76040, 18.27),
        l('Energia Ciudadana', 5471, 1.31),
        l('Unión de los Neuquinos', 6527, 1.57),
        l('Partido Vecinal Renovador', 5054, 1.21),
        l('Iguales', 7238, 1.74),
        l('Juntos por la Vida', 12347, 2.97),
        l('Nuevo Neuquen', 7952, 1.91),
        l('MID', 4932, 1.19),
        l('Union Popular Federal', 6546, 1.57),
        l('Frente Integrador Neuquino', 5858, 1.41),
      ]),
      candidatura('Ramón Rioseco', 52735, 12.68, [
        l('Libres del Sur', 9474, 2.28),
        l('PTP', 7180, 1.73),
        l('Kolina', 8064, 1.94),
        l('Instrumento Electoral por la Unidad Popular', 7294, 1.75),
        l('Frente de Todos Neuquino', 20723, 4.98),
      ]),
      candidatura('Carlos Eguia', 33095, 7.95, [l('Cumplir', 33095, 7.95)]),
      candidatura('Pablo Cervi', 15571, 3.74, [l('JxC', 15571, 3.74)]),
      candidatura('Patricia Jure', 13513, 3.25, [l('FIT', 13513, 3.25)]),
    ],
  },
  {
    ...DINE,
    slug: 'rio-negro',
    fecha: '2023-04-16',
    recuento: 'definitivo',
    fuente: dine('06/rio_negro_2023_-_elecciones_provinciales_0.pdf'),
    area: {
      electores: 589251,
      votantes: 401599,
      participacion: 68.15,
      votosPositivos: 363195,
      votosEnBlanco: 27082,
      votosNulos: 11322,
    },
    agrupaciones: [
      a('Alianza Nos Une Rio Negro', 'Alberto Weretilneck', 154089, 42.43, {
        listas: [l('JSRN', 113953, 31.38), l('UNE', 40136, 11.05)],
      }),
      a('Cambia RN', 'Aníbal Tortoriello', 86660, 23.86),
      a('Vamos con Todos', 'Silvia Horne', 38298, 10.54),
      a('Primero RN', 'Ariel Rivero', 33338, 9.18),
      a('Unidad PV', 'Gustavo Casas', 16801, 4.63),
      a('Somos UPS', 'Rafael Zamaro', 11680, 3.22),
      a('FIT', 'Gabriel Musa', 10795, 2.97),
      a('PPRN', 'Gabriel Di Tullio', 6182, 1.7),
      a('MAS', 'Aurelio Vázquez', 5352, 1.47),
    ],
  },
  {
    ...DINE,
    slug: 'jujuy',
    fecha: '2023-05-07',
    recuento: 'definitivo',
    fuente: dine('05/jujuy_2023_-_elecciones_provinciales_0.pdf'),
    area: {
      electores: 586870,
      participacion: 74.74,
      votosEnBlanco: 34940,
      votosNulos: 7026,
    },
    agrupaciones: [
      a('FRENTE CAMBIA JUJUY', 'Carlos Sadir', 196714, 49.59),
      a('FRENTE JUSTICIALISTA', 'Ruben Rivarola', 88958, 22.43),
      a('FIT', 'Alejandro Vilca', 50500, 12.73),
      a('UNIDAD POR JUJUY', 'Juan Cardozo', 26464, 6.67),
      a('VIA + LIBERTARIOS', 'Cecilia Garcia Casasco', 12852, 3.24),
      a('JUJUY TIENE FUTURO', 'Rodolfo Tecchi', 12790, 3.22),
      a('LIBRES DEL SUR', 'Jose Chocobar', 4872, 1.23),
      a('POLITICA OBRERA', 'Martin Aldasoro', 3499, 0.88),
    ],
  },
  {
    ...DINE,
    slug: 'la-rioja',
    fecha: '2023-05-07',
    recuento: 'provisorio',
    fuente: dine('06/la_rioja_2023_-_eleccion_provinciales.pdf'),
    area: {
      electores: 302872,
      participacion: 77.11,
      votosPositivos: 199346,
      votosEnBlanco: 10383,
      votosNulos: 2492,
      votosRecurridos: 195,
    },
    agrupaciones: [
      a('Frente de Todos', 'Ricardo Quintela', 100926, 50.63),
      a('Juntos por el Cambio', 'Felipe Alvarez', 63573, 31.89),
      a('La Libertad Avanza', 'Martín Menem', 31023, 15.56),
      a(
        'Frente de Izquierda y los Trabajadores',
        'Carolina Goycochea',
        1947,
        0.98,
      ),
      a('La Rioja Puede', 'Tomas Olmedo', 1021, 0.51),
      a('La Libertad Avanza Frente Liberal', 'Cristian Corzo', 856, 0.43),
    ],
  },
  {
    ...DINE,
    slug: 'misiones',
    fecha: '2023-05-07',
    recuento: 'definitivo',
    fuente: dine('06/misiones_2023_-_elecciones_provinciales.pdf'),
    area: {
      electores: 989148,
      votantes: 695983,
      participacion: 71.03,
      votosEnBlanco: 29917,
      votosNulos: 4582,
    },
    agrupaciones: [
      a('Frente Renovador de la Concordia', 'Hugo PASSALACQUA', 424533, 64.18),
      a('Juntos por el Cambio', 'Martín ARJOL', 175759, 26.57),
      a('La Fuerza de Todos', 'Pablo LENGUAZA', 31952, 4.83),
      a('Frente Amplio', 'Julia PERIE', 11726, 1.77),
      a('Partido Obrero', 'Lorenza VILLANUEVA', 8014, 1.21),
      a('Partido de Integración y Militancia', 'Ninfa ALVARENGA', 3394, 0.51),
      a('Partido Demócrata', 'Jorge PELINSKI', 3041, 0.46),
      a('Por la Vida y los Valores', 'Débora MANGONE', 3065, 0.46),
    ],
  },
  {
    ...DINE,
    slug: 'la-pampa',
    fecha: '2023-05-14',
    recuento: 'definitivo',
    // Same text as la_pampa_2023_-_elecciones_provinciales.pdf; this is the
    // later upload.
    fuente: dine('06/la_pampa_2023_-_elecciones_provinciales_1.pdf'),
    nota: 'La fuente informa 889 mesas en el lugar de los electores habilitados, por lo que electores es null.',
    area: {
      mesas: 889,
      votantes: 220363,
      participacion: 73.61,
      votosEnBlanco: 13673,
      votosNulos: 2755,
    },
    agrupaciones: [
      a('Justicialista Pampeano', 'Sergio Zillioto', 97198, 47.66),
      a('Juntos por el Cambio', 'Martín Berhongaray', 85855, 42.1),
      a('Comunidad Organizada', 'Juan Carlos Tierno', 13907, 6.82),
      a('FIT', 'Luciano González Cabiati', 2842, 1.39),
      a('Movimiento Federalista Pampeano', 'Héctor Fazzini', 2149, 1.05),
      a('Partido desde el Pie', 'Claudio Acosta', 1984, 0.97),
    ],
  },
  {
    ...DINE,
    slug: 'salta',
    fecha: '2023-05-14',
    recuento: 'definitivo',
    fuente: dine('05/salta_2023_-_elecciones_provinciales_0.pdf'),
    nota: 'La fuente rotula como votos válidos el total de votos afirmativos e informa 710.962, mientras que las agrupaciones suman 710.684. Se conservan los valores impresos.',
    area: {
      electores: 1082462,
      votantes: 752841,
      participacion: 69.55,
      votosPositivos: 710962,
      votosEnBlanco: 41278,
      votosNulos: 879,
    },
    agrupaciones: [
      a('Gustavo Gobernador', 'Gustavo Saenz', 337621, 47.51),
      a('JxC', 'Miguel Nanni Valero', 122766, 17.27),
      a('Avancemos', 'Emiliano Estrada', 114867, 16.16),
      a('Entre Todos', 'Walter Raul Wayar', 36537, 5.14),
      a('Salta Para Todos', 'Lia Verónica Caliva', 20646, 2.91),
      a('Salta Avanza', 'Lucio Paz Martinez', 19028, 2.68),
      a('FIT', 'Claudio Del Pla', 15404, 2.17),
      a('PO', 'Violeta Gil', 14175, 1.99),
      a('Salta Va', 'Mauro Sabbadini', 10108, 1.42),
      a('PTSoc', 'Daniela Planes Saiz', 7511, 1.06),
      a('Instrumento Electoral', 'Ramiro Escotorin', 7051, 0.99),
      a('MAS', 'Marcos Tognolini', 4970, 0.7),
    ],
  },
  {
    ...DINE,
    slug: 'tierra-del-fuego',
    fecha: '2023-05-14',
    recuento: 'definitivo',
    fuente: dine('05/tierra_del_fuego_2023_-_elecciones_provinciales_0.pdf'),
    area: {
      electores: 147064,
      votantes: 104829,
      participacion: 71.28,
      votosPositivos: 80218,
      votosEnBlanco: 22083,
      votosNulos: 2528,
    },
    agrupaciones: [
      a('Frente Unidos Hacemos Futuro', 'Gustavo Melella', 52438, 65.37),
      a('Propuesta Republicana PRO', 'Hector Stefani', 11309, 14.1),
      a('Republicanos Unidos', 'Andrea Almiron', 7656, 9.54),
      a('Juntos por el Cambio Tierra del Fuego', 'Pablo Blanco', 5759, 7.18),
      a(
        'Frente de Izquierda y Trabajadores Unidad',
        'Lucia Fernandez',
        3056,
        3.81,
      ),
    ],
  },
  {
    ...DINE,
    slug: 'san-luis',
    fecha: '2023-06-11',
    recuento: 'provisorio',
    fuente: dine('07/san_luis_2023_-_elecciones_provinciales_0.pdf'),
    nota: NOTA_LEMAS,
    area: {
      electores: 420178,
      participacion: 71.28,
      votosPositivos: 287279,
      votosEnBlanco: 7789,
      votosNulos: 3454,
      votosRecurridos: 963,
    },
    agrupaciones: [
      lema('Cambia SL', 152978, 53.25, [
        l('Avanzar', 151961, 52.9, 'Claudio Poggi'),
        l('Encuentro Multisectorial', 1017, 0.35, 'Eduardo Mones'),
      ]),
      lema('Unión x SL', 131536, 45.79, [
        l('Celeste Unidad', 127255, 44.3, 'Jorge Fernandez'),
        l('Blanca, Azul y Blanca', 1952, 0.68, 'Marcelo Amitrano'),
        l('Movimiento Evita', 1470, 0.51, 'Mariela Cross'),
        l('Modelo Productivo', 859, 0.3, 'Diego Gonzalez'),
      ]),
      lema('FIT', 2233, 0.78, [l('FIT Unidad', 2233, 0.78, 'Johana Gomez')]),
      lema('MAS', 532, 0.19, [
        l('Mov al Socialismo', 532, 0.19, 'Ítalo Gallardo'),
      ]),
    ],
  },
  {
    ...DINE,
    slug: 'tucuman',
    fecha: '2023-06-11',
    // No footnote; the PDF title metadata reads "Tucumán 2023 para WEB
    // PROVISIONALES", like the other provisional reports.
    recuento: 'provisorio',
    fuente: dine('07/tucuman_2023_-_elecciones_provinciales_0.pdf'),
    nota: 'La elección estaba prevista para el 14 de mayo y se reprogramó para el 11 de junio por el Decreto 1620/1.',
    area: {
      electores: 1312188,
      votantes: 976469,
      participacion: 83.73,
      votosEnBlanco: 28264,
      votosNulos: 14312,
      votosRecurridos: 1318,
      votosImpugnados: 263,
    },
    agrupaciones: [
      a('Frente de Todos por Tucumán', 'Osvaldo Jaldo', 540881, 58.02),
      a('Frente Juntos por el Cambio', 'Roberto Sanchez', 327140, 35.09),
      a('Fuerza Republicana', 'Ricardo Bussi', 37846, 4.06),
      a('Movimiento Libres del Sur', 'Federico Masso', 14843, 1.59),
      a(
        'Frente de Izquierda y de los Trabajadores',
        'Martin Correa',
        6532,
        0.7,
      ),
      a('Politica Obrera', 'Raquel Grassino', 3629, 0.39),
      a('Nos une el Cambio', 'Juan Coria', 1092, 0.12),
      a('Camino a la Lealtad', 'Luis Benjamin Burgos', 349, 0.04),
    ],
  },
  {
    ...DINE,
    slug: 'cordoba',
    fecha: '2023-06-25',
    recuento: 'provisorio',
    fuente: dine('07/cordoba_2023_-_elecciones_provinciales_0.pdf'),
    nota: 'La fuente publica los porcentajes sobre votos válidos, que incluyen los votos en blanco (42,76 % para Martín Llaryora). Aquí se recalculan sobre los votos positivos.',
    baseImpresa: 'votos-validos',
    area: {
      electores: 3051544,
      votantes: 1979742,
      participacion: 68.27,
      votosEnBlanco: 94430,
      votosNulos: 50075,
      votosRecurridos: 2138,
      votosImpugnados: 5052,
    },
    agrupaciones: [
      a('Hacemos Unidos por Córdoba', 'Martin Llaryora', 822057, 42.76),
      a('Juntos por el Cambio', 'Luis Juez', 764406, 39.76),
      a('Encuentro Vecinal', 'Aurelio García Elorrio', 57903, 3.01),
      a('La Libertad Avanza', 'Agustín Spaccesi', 47822, 2.49),
      a(
        'Frente de Izquierda y los Trabajadores - Unidad',
        'Liliana Olivero',
        45553,
        2.37,
      ),
      a('Creo en Córdoba de Todos', 'Federico Alessandri', 41523, 2.16),
      a('Popular', 'Patricia Bon', 16714, 0.87),
      a('Frente Liberal Demócrata Desarrollista', 'Rodolfo Eiben', 10694, 0.56),
      a('Partido Humanista', 'Fernando Schüle', 9687, 0.5),
      a('Movimiento al Socialismo', 'Julia Di Santi', 7046, 0.37),
      a('Union Popular Federal', 'Mario Peral', 4642, 0.24),
    ],
  },
  {
    ...DINE,
    slug: 'formosa',
    fecha: '2023-06-25',
    recuento: 'provisorio',
    fuente: dine('07/formosa_2023_-_elecciones_provinciales_0.pdf'),
    nota: 'La fuente imprime 677.794 votos para Fernando Carbajal (Frente Amplio Formoseño). Se publica el valor corregido de 67.794 porque es el único coherente con el total de 334.903 votos positivos y con el 20,24 % que imprime la misma fuente.',
    area: {
      electores: 479879,
      votantes: 354115,
      participacion: 74.86,
      votosPositivos: 334903,
      votosEnBlanco: 15011,
      votosNulos: 3335,
      votosRecurridos: 618,
      votosImpugnados: 248,
    },
    agrupaciones: [
      a('Partido Justicialista', 'Gildo Insfran', 234161, 69.92),
      // The source prints 677794, a typo for 67794.
      a('Frente Amplio Formoseño', 'Fernando Carbajal', 67794, 20.24, {
        votosImpresos: 677794,
      }),
      a('Libertad, Trabajo y Progreso', 'Francisco Paoltroni', 31775, 9.49),
      a('Partido Obrero', 'Fabian Servin', 1173, 0.35),
    ],
  },
  {
    slug: 'chubut',
    fecha: '2023-07-30',
    recuento: 'provisorio',
    fuente: fuente(
      'Tribunal Electoral de la Provincia del Chubut',
      'https://datosoficiales.juschubut.gov.ar/2023/provinciales/generales/provisorio/',
    ),
    fuenteFecha: fuente(
      'Cámara Nacional Electoral',
      'https://www.electoral.gob.ar/nuevo/paginas/pdf/BEP%204-2023.pdf',
    ),
    nota: 'Los porcentajes de la fuente se calcularon sobre el total de votos de la categoría; aquí se recalculan sobre los votos positivos. votantes corresponde a los votos procesados informados por la fuente.',
    baseImpresa: 'votos-categoria',
    area: {
      electores: 474242,
      mesas: 1416,
      mesasEscrutadas: 1416,
      votantes: 328573,
      participacion: 69.28,
      votosEnBlanco: 25358,
      votosNulos: 7685,
      votosRecurridos: 1059,
      votosImpugnados: 96,
    },
    agrupaciones: [
      a(
        'ALIANZA JUNTOS POR EL CAMBIO',
        'TORRES, IGNACIO AGUSTIN',
        116432,
        35.71,
        {
          id: '1103',
          color: '#ea991d',
        },
      ),
      a('ALIANZA ARRIBA CHUBUT', 'LUQUE, JUAN PABLO', 111203, 34.11, {
        id: '1102',
        color: '#33c0ed',
      }),
      a(
        'ALIANZA POR LA LIBERTAD INDEPENDIENTE CHUBUTENSE (PLICH)',
        'TREFFINGER, CESAR HERNAN',
        42969,
        13.18,
        { id: '1105', color: '#08090b' },
      ),
      a(
        'ALIANZA FRENTE DE IZQUIERDA Y DE TRABAJADORES – Unidad (FIT-U)',
        'SAAVEDRA, EMILSE ELIZABETH',
        13918,
        4.27,
        { id: '1104', color: '#f03343' },
      ),
      a(
        'PARTIDO GENERACIÓN PARA UN ENCUENTRO NACIONAL (GEN)',
        'PETERSEN, OSCAR CARLOS',
        7299,
        2.24,
        { id: '69', color: '#ed1c24' },
      ),
    ],
  },
  {
    slug: 'santa-cruz',
    fecha: '2023-08-13',
    simultanea: true,
    recuento: 'provisorio',
    fuente: fuente(
      'Gobierno de la Provincia de Santa Cruz',
      'https://santacruz.gob.ar/elecciones/2023/paso/',
    ),
    nota: `Elección general provincial realizada el mismo día que las PASO nacionales. ${NOTA_LEMAS}`,
    area: {
      electores: 265397,
      mesas: 913,
      mesasEscrutadas: 897,
      votantes: 183424,
      participacion: 69.11,
      votosPositivos: 161276,
      votosEnBlanco: 18329,
      votosNulos: 3613,
      votosRecurridos: 166,
      votosImpugnados: 35,
    },
    agrupaciones: [
      lema(
        'POR SANTA CRUZ',
        74981,
        46.49,
        [
          l('SANTA CRUZ PUEDE', 53408, null, 'VIDAL CLAUDIO ORLANDO'),
          l('ENCUENTRO POR SANTA CRUZ', 7565, null, 'GARDONIO DANIEL JOSE'),
          l('CAMBIANDO SANTA CRUZ', 6341, null, 'CARAMBIA JOSE MARIA'),
          l('CONSENSO PRO SANTA CRUZ', 2699, null, 'MARKIC MARIO GRAGORIO'),
          l('SOMOS SANTA CRUZ', 2636, null, 'ACEVEDO SERGIO EDGARDO'),
          l(
            'MILEI (MOV. INTEGR. LIBERAL E INDEP.)',
            2332,
            null,
            'FERRARA RUBEN ADRIAN',
          ),
        ],
        { id: '704' },
      ),
      lema(
        'UNION POR LA PATRIA',
        70629,
        43.79,
        [
          l('CONSTRUYAMOS JUNTOS', 35966, null, 'GRASSO PABLO MIGUEL ANGEL'),
          l('NACE UNA ESPERANZA', 34255, null, 'BELLONI HECTOR JAVIER'),
          l('UNIDOS POR SANTA CRUZ', 408, null, 'POLKE GUILLERMO ESTEBAN'),
        ],
        { id: '702' },
      ),
      lema(
        'CAMBIA SANTA CRUZ',
        13694,
        8.49,
        [
          l('JUNTOS POR SANTA CRUZ', 11681, null, 'REYES ROXANA NAHIR CLAUDIA'),
          l('EL CAMBIO VERDADERO', 2013, null, 'ZEIDAN MIREY SALECH'),
        ],
        { id: '701' },
      ),
      a(
        'FRENTE DE IZQUIERDA Y DE TRABAJADORES - UNIDAD',
        'VALENTIN JUAN MANUEL',
        1683,
        1.04,
        { id: '703' },
      ),
      lema(
        'MOVIMIENTO AL SOCIALISMO',
        289,
        0.18,
        [l('IZQUIERDA ANTICAPITALISTA', 289, null, 'NAUTO GUSTAVO DANIEL')],
        { id: '13' },
      ),
    ],
  },
  {
    slug: 'santa-fe',
    fecha: '2023-09-10',
    recuento: 'definitivo',
    fuente: fuente(
      'Tribunal Electoral de la Provincia de Santa Fe',
      'https://www.santafe.gov.ar/tribunalelectoral/wp-content/uploads/sites/84/2023/09/G.pdf',
    ),
    fuenteDepartamentos: fuente(
      'Tribunal Electoral de la Provincia de Santa Fe',
      'https://www.santafe.gov.ar/tribunalelectoral/wp-content/uploads/sites/84/2024/08/resultadosGenerales2023.ods',
    ),
    nota: 'La fuente publica los porcentajes sobre votos válidos, que incluyen los votos en blanco (55,71 % para Maximiliano Pullaro). Aquí se recalculan sobre los votos positivos.',
    baseImpresa: 'votos-validos',
    area: {
      electores: 2813695,
      mesasEscrutadas: 8306,
      votantes: 1919625,
      participacion: 68.22,
      votosPositivos: 1765068,
      votosEnBlanco: 87209,
      votosNulos: 67348,
    },
    agrupaciones: [
      a(
        'UNIDOS PARA CAMBIAR SANTA FE',
        'PULLARO MAXIMILIANO NICOLAS',
        1031964,
        55.71,
        { id: '102' },
      ),
      a('JUNTOS AVANCEMOS', null, 544468, 29.39, { id: '83' }),
      a('VIVA LA LIBERTAD', null, 113985, 6.15, { id: '38' }),
      a('FRENTE DE IZQUIERDA Y DE TRABAJADORES -', null, 74651, 4.03, {
        id: '95',
      }),
    ],
    departamentos: DEPARTAMENTOS_SANTA_FE.map(
      ([id, nombre, votosEnBlanco, votosNulos, votos]) => ({
        id,
        nombre,
        area: { votosEnBlanco, votosNulos },
        votos,
      }),
    ),
  },
  {
    slug: 'chaco',
    fecha: '2023-09-17',
    recuento: 'definitivo',
    // Scanned document with an unreliable text layer; figures were read from
    // the page image and checked against the printed totals.
    fuente: fuente(
      'Tribunal Electoral de la Provincia del Chaco',
      'https://www.electoralchaco.gob.ar/archivos/ano2023/generales/resultados/ResultadosEleccionesGenerales.pdf',
    ),
    area: {
      electores: 998377,
      mesas: 2951,
      mesasEscrutadas: 2950,
      votantes: 729756,
      participacion: 73.09,
      votosPositivos: 685072,
      votosEnBlanco: 40149,
      votosNulos: 4535,
    },
    agrupaciones: [
      a('JUNTOS POR EL CAMBIO', null, 316524, 46.2, { id: '0653' }),
      a('FRENTE CHAQUEÑO', null, 286085, 41.76, { id: '0652' }),
      a('CORRIENTE DE EXPRESIÓN RENOVADA', null, 34596, 5.05, { id: '0665' }),
      a('LA LIBERTAD AVANZA', null, 23272, 3.4, { id: '0659' }),
      a('FRENTE INTEGRADOR', null, 14173, 2.07, { id: '0610' }),
      a('LIBERTARIOS EN ACCIÓN', null, 5613, 0.82, { id: '0668' }),
      a('PARTIDO DEL OBRERO', null, 4809, 0.7, { id: '0071' }),
    ],
  },
  {
    slug: 'mendoza',
    fecha: '2023-09-24',
    recuento: 'definitivo',
    fuente: fuente(
      'Junta Electoral de la Provincia de Mendoza',
      'https://jusmendoza.gob.ar/wp-content/uploads/2024/03/Escrutinio-Definitivo-24-09-2023-Gobernador-%C2%B7-Senador-%C2%B7-Diputados.pdf',
    ),
    fuenteDepartamentos: fuente(
      'Junta Electoral de la Provincia de Mendoza',
      'https://jusmendoza.gob.ar/escrutinios-definitivos-elecciones-generales-de-mendoza/',
    ),
    area: {
      electores: 1488736,
      mesas: 4350,
      mesasEscrutadas: 4350,
      votantes: 1017252,
      participacion: 68.33,
      votosPositivos: 932261,
      votosEnBlanco: 48377,
      votosNulos: 36614,
    },
    // Candidate names come from the department reports of the same count.
    agrupaciones: [
      a('CAMBIA MENDOZA', 'CORNEJO Alfredo', 368313, 39.51, { id: '501' }),
      a('LA UNION MENDOCINA', 'DE MARCHI Omar', 276784, 29.69, { id: '504' }),
      a('ELEGÍ MENDOZA', 'PARISI Omar', 137334, 14.73, { id: '502' }),
      a('PARTIDO VERDE', 'VADILLO Mario', 110402, 11.84, { id: '181' }),
      a(
        'FRENTE DE IZQUIERDA Y DE TRABAJADORES - UNIDAD',
        'JIMENEZ Lautaro',
        39428,
        4.23,
        { id: '503' },
      ),
    ],
    departamentos: DEPARTAMENTOS_MENDOZA.map(
      ([
        id,
        nombre,
        electores,
        mesas,
        mesasEscrutadas,
        votantes,
        participacion,
        votosPositivos,
        votosEnBlanco,
        votosNulos,
        votos,
      ]) => ({
        id,
        nombre,
        area: {
          electores,
          mesas,
          mesasEscrutadas,
          votantes,
          participacion,
          votosPositivos,
          votosEnBlanco,
          votosNulos,
        },
        votos,
      }),
    ),
  },
  {
    slug: 'entre-rios',
    fecha: '2023-10-22',
    simultanea: true,
    recuento: 'definitivo',
    fuente: fuente(
      'Dirección General de Estadística y Censos de Entre Ríos',
      'https://www.entrerios.gov.ar/dgec/wp-content/uploads/2025/11/partElectoral_3.xlsx',
    ),
    // The same series matches the totals of the CNE definitive count record.
    fuentesExtra: [
      fuente(
        'Cámara Nacional Electoral',
        'https://www.electoral.gob.ar/nuevo/paginas/pdf/actas_escrutinio/2023/GENERALES/ENTRE%20RIOS.pdf',
      ),
    ],
    nota: 'Resultados del escrutinio definitivo publicados por la Dirección General de Estadística y Censos de Entre Ríos con datos de la Cámara Nacional Electoral. No incluyen votos de electores residentes en el exterior ni privados de la libertad.',
    area: {
      votantes: 897487,
      votosEnBlanco: 104107,
      votosNulos: 7485,
    },
    agrupaciones: [
      a(
        'Juntos por el Cambio-Juntos por Entre Ríos',
        'Rogelio Frigerio',
        327574,
      ),
      a('Unión por la Patria-Más por Entre Ríos', 'Adán Bahl', 309929),
      a('La Libertad Avanza', 'Sebastián Etchevehere', 148392),
    ],
    departamentos: DEPARTAMENTOS_ENTRE_RIOS.map(
      ([id, nombre, votantes, votosEnBlanco, votosNulos, votos]) => ({
        id,
        nombre,
        area: { votantes, votosEnBlanco, votosNulos },
        votos,
      }),
    ),
  },
  {
    slug: 'san-juan',
    fecha: '2023-07-02',
    fuentesExtra: [
      fuente(
        'Poder Judicial de San Juan',
        'https://www.jussanjuan.gov.ar/informacion-destacada/readecuacion-del-cronograma-electoral/',
      ),
    ],
    nota: 'La elección de gobernador y vicegobernador, prevista para el 14 de mayo, se realizó el 2 de julio. Al consultar las fuentes oficiales no se encontró un documento accesible con los votos.',
  },
]

export const PROVINCIALES_2023 = ELECCIONES.map(item => ({
  licencia: null,
  simultanea: false,
  nota: null,
  fuentesExtra: [],
  departamentos: [],
  ...item,
  id: idEleccion(ANIO, item.slug, 'general'),
  provincia: provinciaPorSlug(item.slug),
}))

export function eleccionesProvinciales2023() {
  return PROVINCIALES_2023.map(item => ({
    anio: ANIO,
    tipo: 'general',
    fecha: item.fecha,
    fechaConfirmada: true,
    estado: 'realizada',
    id: item.id,
    provincia: item.provincia,
    cargos: ['gobernador'],
    simultaneaConNacional: item.simultanea,
    nota: item.nota,
    fuentes: [
      item.fuenteFecha ?? CALENDARIO_2023,
      item.fuente,
      item.fuenteDepartamentos,
      ...item.fuentesExtra,
    ].filter(Boolean),
  }))
}
