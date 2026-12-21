import * as XLSX from 'xlsx'
import { PAGINA_EMAE } from '@/actividad/emae/catalogo.js'

function libroDesdeHojas(hojas) {
  const libro = XLSX.utils.book_new()
  for (const [nombre, filas] of Object.entries(hojas)) {
    XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet(filas), nombre)
  }
  return XLSX.write(libro, { type: 'buffer', bookType: 'xls' })
}

const ENCABEZADO_GENERAL = [
  'Período',
  null,
  'Índice Serie Original\n2004=100',
  'Var % respecto a igual período del año anterior',
  'Índice Serie Desestacionalizada\n2004=100',
  'Var % respecto al mes anterior',
  'Índice Serie Tendencia-Ciclo\n2004=100',
  'Var % respecto al mes anterior',
]

const ENCABEZADO_SECTORES = [
  'Período',
  null,
  'A -  Agricultura, ganadería, caza y silvicultura ',
  'B - Pesca',
  'C - Explotación de minas y canteras',
  'D - Industria manufacturera',
  'E - Electricidad, gas y agua',
  'F - Construcción',
  'G - Comercio mayorista, minorista y reparaciones',
  'H - Hoteles y restaurantes',
  'I - Transporte y comunicaciones',
  'J - Intermediación financiera',
  'K - Actividades inmobiliarias, empresariales y de alquiler',
  'L - Administración pública y defensa; planes de seguridad social de afiliación obligatoria',
  'M - Enseñanza',
  'N - Servicios sociales y de salud',
  'O - Otras actividades de servicios comunitarios, sociales y personales',
  'Impuestos netos de subsidios',
]

export function htmlPaginaEmaeFixture() {
  return `
    <a href="../../ftp/cuadros/economia/sh_emae_mensual_base2004.xls">nivel general</a>
    <a href="/ftp/cuadros/economia/sh_emae_actividad_base2004.xls">sectores</a>
    <a href="${PAGINA_EMAE}">EMAE</a>
  `
}

export function libroEmaeGeneralFixture({ sinTendencia = false } = {}) {
  const filas = [
    [
      'Estimador Mensual de Actividad Económica. Números índice, base 2004=100 y variaciones porcentuales',
    ],
    [],
    ENCABEZADO_GENERAL,
    [],
    [],
    [
      2004,
      'Enero',
      92.62750602691052,
      0,
      98.45646998899193,
      null,
      96.02247088740788,
      null,
    ],
    [
      null,
      'Febrero',
      90.18617931655959,
      0,
      98.16113151201523,
      -0.3,
      96.6288693697017,
      0.63,
    ],
    [
      2025,
      'Septiembre',
      151.7040289463116,
      4.77,
      153.61046282295612,
      0.29,
      153.1702193918301,
      0.16,
    ],
    [
      2026,
      'Agosto',
      148.11390619660548,
      -1.5044556770284156,
      150.76181080933824,
      0.14,
      153.1733545359659,
      -0.08,
    ],
    [
      null,
      'Septiembre',
      150.03304949332113,
      -1.1014615048210108,
      152.20995230457635,
      0.96,
      153.06469744546723,
      -0.07,
    ],
    [
      null,
      'Octubre',
      150.01754084220485,
      -1.84247035630708,
      152.1511612675318,
      -0.04,
      152.9687497859955,
      -0.06,
    ],
    [],
    ['Fuente: INDEC.'],
  ]
  if (sinTendencia) {
    for (const fila of filas) {
      if (fila.length > 6) fila[6] = null
    }
    filas[2][6] = null
  }
  return libroDesdeHojas({ Tabla: filas })
}

export function libroEmaeSectoresFixture() {
  const indices = [
    [
      'Estimador Mensual de Actividad Económica. Números índice, base 2004=100 y variaciones porcentuales',
    ],
    [],
    ENCABEZADO_SECTORES,
    [],
    [],
    [
      2004,
      'Enero',
      65.99535021807492,
      42.54786775960567,
      100.7,
      91.45,
      99.9,
      95.9,
      92.0,
      108.4,
      95.5,
      103.8,
      91.4,
      97.2,
      95.6,
      94.1,
      97.0,
      98.3,
    ],
    [
      2026,
      'Septiembre',
      73.9113465648328,
      148.90105544508432,
      138.92,
      121.15,
      144.6,
      144.2,
      152.8,
      180.7,
      182.0,
      198.6,
      160.5,
      158.2,
      173.8,
      182.7,
      120.2,
      188.5,
    ],
    [
      null,
      'Octubre',
      71.03074845158042,
      57.91661942365274,
      142.97739484357209,
      126.99220556774098,
      142.15,
      132.74,
      150.91,
      202.56,
      181.56,
      205.14,
      162.61,
      157.84,
      173.46,
      178.43,
      128.84,
      182.17,
    ],
    [],
    ['Fuente: INDEC.'],
  ]

  const yoy = [
    [
      'Estimador Mensual de Actividad Económica  por sector de actividad. Variación porcentual respecto a igual período del año anterior',
    ],
    [],
    ENCABEZADO_SECTORES,
    [],
    [],
    [
      2026,
      'Septiembre',
      -2.0747191073606563,
      -48.383156704722154,
      10.99,
      -2.19,
      4.08,
      3.87,
      -0.9,
      8.46,
      -2.05,
      -11.3,
      -0.3,
      -1.78,
      -0.27,
      0.14,
      -2.24,
      -1.18,
    ],
    [
      null,
      'Octubre',
      -0.9401320079566955,
      -51.1007304082835,
      11.532321310277748,
      -2.612891927248673,
      2.58,
      -0.11,
      -5.62,
      8.44,
      -3.2,
      -2.68,
      -0.4,
      -1.56,
      -0.09,
      0.57,
      0,
      -4.01,
    ],
    [],
    [
      'Nota: no se dispone de un indicador mensual específico del sector de actividad "P. Servicios de hogares privados que contratan servicio doméstico" .',
    ],
    ['Fuente: INDEC.'],
  ]

  return libroDesdeHojas({
    'Tabla Letras': indices,
    'Tabla Var Letras': yoy,
  })
}
