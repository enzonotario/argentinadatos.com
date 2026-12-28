export const FUENTE_PERFIL =
  'INDEC. Encuesta Permanente de Hogares. Mercado de trabajo. Tasas e indicadores socioeconómicos. Total 31 aglomerados urbanos.'

export const METODOLOGIA_PERFIL =
  'Datos del total de 31 aglomerados urbanos tomados de los cuadros 1.1 a 1.7 y 2.1 a 2.5 del libro de tasas e indicadores de la EPH. Los cuadros 1.x empiezan en 2017-T1 y los de informalidad (2.x) en 2023-T4. La población está en miles de personas. Las tasas y participaciones están en porcentaje. En ocupados y desocupados, participacion es el porcentaje de la población de referencia de cada dimensión y tasa es la parte de la tasa de empleo o de desocupación que aporta esa categoría, en puntos porcentuales. tasa queda en null cuando INDEC no publica esa categoría en el cuadro de composición, y participacion queda en null cuando no figura en el cuadro de distribución. El signo "-" de INDEC se publica como 0, porque indica cero absoluto; las celdas vacías y "///" se publican como null. Las sumas pueden diferir levemente de 100 por redondeo.'

export const RECURSOS_PERFIL = [
  {
    id: 'poblacion',
    ruta: '/v1/eph/mercado-trabajo/poblacion',
    nombre:
      'Población, tasas principales y presión sobre el mercado de trabajo',
    cuadros: ['1.1', '1.2', '1.3'],
  },
  {
    id: 'grupos',
    ruta: '/v1/eph/mercado-trabajo/grupos',
    nombre: 'Tasas de actividad, empleo y desocupación por grupo',
    cuadros: ['1.3'],
  },
  {
    id: 'ocupados',
    ruta: '/v1/eph/mercado-trabajo/ocupados',
    nombre: 'Perfil de la población ocupada',
    cuadros: ['1.4', '1.5'],
  },
  {
    id: 'desocupados',
    ruta: '/v1/eph/mercado-trabajo/desocupados',
    nombre: 'Perfil de la población desocupada',
    cuadros: ['1.6', '1.7'],
  },
  {
    id: 'informalidad',
    ruta: '/v1/eph/mercado-trabajo/informalidad',
    nombre: 'Informalidad laboral',
    cuadros: ['2.1', '2.2', '2.3', '2.4', '2.5'],
  },
]

function categoria(id, nombre, alias = []) {
  return { id, nombre, etiquetas: [nombre, ...alias] }
}

function dimension(id, nombre, categorias, opciones = {}) {
  return {
    id,
    nombre,
    etiquetas: [nombre, ...(opciones.alias || [])],
    base: opciones.base,
    categorias,
  }
}

const NS_NR = categoria('ns-nr', 'Ns/Nr')

const SEXO_EDAD = dimension('sexo-edad', 'Sexo y grupos de edad', [
  categoria('mujeres-hasta-29', 'Mujeres hasta 29 años'),
  categoria('mujeres-30-64', 'Mujeres de 30 a 64 años'),
  categoria('mujeres-65-y-mas', 'Mujeres de 65 años y más'),
  categoria('varones-hasta-29', 'Varones hasta 29 años'),
  categoria('varones-30-64', 'Varones de 30 a 64 años'),
  categoria('varones-65-y-mas', 'Varones de 65 años y más'),
])

const PARENTESCO = dimension('parentesco', 'Relación de parentesco', [
  categoria('jefe-de-hogar', 'Jefe de hogar'),
  categoria('conyuge', 'Cónyuge'),
  categoria('hijos', 'Hijos'),
  categoria('otros-componentes', 'Otros componentes'),
])

const NIVEL_EDUCATIVO = dimension('nivel-educativo', 'Nivel educativo', [
  categoria('primario-incompleto', 'Primario incompleto'),
  categoria('primario-completo', 'Primario completo'),
  categoria('secundario-incompleto', 'Secundario incompleto'),
  categoria('secundario-completo', 'Secundario completo'),
  categoria(
    'superior-universitario-incompleto',
    'Superior y universitario incompleto',
  ),
  categoria(
    'superior-universitario-completo',
    'Superior y universitario completo',
  ),
  categoria('sin-instruccion', 'Sin instrucción'),
])

const ESTABLECIMIENTOS = [
  categoria('estatal', 'Estatal'),
  categoria('privado', 'Privado'),
  categoria('otro-tipo', 'De otro tipo'),
  NS_NR,
]

const CALIFICACIONES = [
  categoria('profesional', 'Profesional'),
  categoria('tecnico', 'Técnico'),
  categoria('operativo', 'Operativo'),
  categoria('no-calificado', 'No calificado'),
  categoria('no-definido', 'No definido'),
]

export const DIMENSIONES_OCUPADOS = [
  SEXO_EDAD,
  PARENTESCO,
  NIVEL_EDUCATIVO,
  dimension('categoria-ocupacional', 'Categoría ocupacional', [
    categoria('asalariado', 'Asalariado'),
    categoria('patron', 'Patrón'),
    categoria('cuenta-propia', 'Cuenta propia'),
    categoria(
      'trabajador-familiar-sin-remuneracion',
      'Trabajador familiar sin remuneración',
    ),
  ]),
  dimension(
    'descuento-jubilatorio',
    'Descuento jubilatorio',
    [
      categoria(
        'con-descuento-jubilatorio',
        'Con descuento jubilatorio (formal)',
      ),
      categoria(
        'sin-descuento-jubilatorio',
        'Sin descuento jubilatorio (informal)',
      ),
    ],
    { alias: ['Asalariados'], base: 'Población asalariada' },
  ),
  dimension(
    'aportes-propios',
    'Aportes propios',
    [
      categoria('con-aportes-propios', 'Con aportes propios'),
      categoria('sin-aportes-propios', 'Sin aportes propios'),
    ],
    {
      alias: ['Asalariados sin descuento jubilatorio (informales)'],
      base: 'Población asalariada sin descuento jubilatorio',
    },
  ),
  dimension(
    'tipo-establecimiento',
    'Tipo de establecimiento',
    ESTABLECIMIENTOS,
  ),
  dimension('intensidad', 'Intensidad de la ocupación', [
    categoria('subocupado', 'Subocupado'),
    categoria('ocupado-pleno', 'Ocupado pleno'),
    categoria('sobreocupado', 'Sobreocupado'),
    categoria(
      'no-trabajo-semana-referencia',
      'No trabajó en la semana de referencia',
    ),
  ]),
  dimension(
    'calificacion',
    'Calificación de la ocupación principal',
    CALIFICACIONES,
  ),
  dimension('rama', 'Rama de actividad de la ocupación principal', [
    categoria('actividades-primarias', 'Actividades primarias'),
    categoria('industria-manufacturera', 'Industria manufacturera'),
    categoria('construccion', 'Construcción'),
    categoria('comercio', 'Comercio'),
    categoria('hoteles-restaurantes', 'Hoteles y restaurantes'),
    categoria(
      'transporte-almacenamiento-comunicaciones',
      'Transporte, almacenamiento y comunicaciones',
    ),
    categoria(
      'servicios-financieros-alquiler-empresariales',
      'Servicios financieros, de alquiler y empresariales',
    ),
    categoria(
      'administracion-publica',
      'Administración pública, defensa y seguridad social',
    ),
    categoria('ensenanza', 'Enseñanza'),
    categoria('servicios-sociales-salud', 'Servicios sociales y de salud'),
    categoria('servicio-domestico', 'Servicio doméstico'),
    categoria(
      'otros-servicios',
      'Otros servicios comunitarios, sociales y personales',
    ),
    categoria('otras-ramas', 'Otras ramas'),
    categoria(
      'actividades-no-bien-especificadas',
      'Actividades no bien especificadas',
    ),
  ]),
]

const SIN_OCUPACION_ANTERIOR = categoria(
  'sin-ocupacion-anterior',
  'Desocupados sin ocupación anterior',
)
const BASE_ULTIMA = 'Población desocupada con ocupación anterior'

export const DIMENSIONES_DESOCUPADOS = [
  SEXO_EDAD,
  PARENTESCO,
  NIVEL_EDUCATIVO,
  dimension('tiempo-busqueda', 'Tiempo de búsqueda de empleo', [
    categoria('menos-1-mes', 'Menos de 1 mes'),
    categoria('1-3-meses', 'De 1 a 3 meses'),
    categoria('3-6-meses', 'Más de 3 a 6 meses', ['De 3 a 6 meses']),
    categoria('6-12-meses', 'Más de 6 a 12 meses', ['De 6 a 12 meses']),
    categoria('mas-1-anio', 'Más de 1 año'),
    NS_NR,
  ]),
  dimension('tipo-desocupado', 'Tipo de desocupado', [
    categoria('con-ocupacion-anterior', 'Con ocupación anterior'),
    categoria('sin-ocupacion-anterior', 'Sin ocupación anterior'),
    NS_NR,
  ]),
  dimension(
    'categoria-ocupacional',
    'Categoría ocupacional en la última ocupación',
    [
      categoria('asalariado', 'Asalariado'),
      categoria('no-asalariado', 'No asalariado'),
      NS_NR,
      SIN_OCUPACION_ANTERIOR,
    ],
    { base: BASE_ULTIMA },
  ),
  dimension(
    'tipo-establecimiento',
    'Tipo de establecimiento de la última ocupación',
    [...ESTABLECIMIENTOS, SIN_OCUPACION_ANTERIOR],
    { alias: ['Tipo de establecimiento'], base: BASE_ULTIMA },
  ),
  dimension(
    'calificacion',
    'Calificación de la última ocupación',
    [...CALIFICACIONES, SIN_OCUPACION_ANTERIOR],
    { base: BASE_ULTIMA },
  ),
  dimension(
    'rama',
    'Rama de actividad de la última ocupación',
    [
      categoria('industria-manufacturera', 'Industria manufacturera'),
      categoria('construccion', 'Construcción'),
      categoria('comercio', 'Comercio'),
      categoria('servicio-domestico', 'Servicio doméstico'),
      categoria('resto-ramas', 'Resto de las ramas'),
      categoria(
        'actividades-no-bien-especificadas',
        'Actividades no bien especificadas',
      ),
      SIN_OCUPACION_ANTERIOR,
    ],
    { base: BASE_ULTIMA },
  ),
]

export const GRUPOS_PERFIL = [
  categoria('total', 'Población total', ['Tasa de la población total']),
  categoria('14-y-mas', 'Población de 14 años y más', [
    'Tasa de la población de 14 años y más',
  ]),
  categoria('mujeres', 'Mujeres'),
  categoria('varones', 'Varones'),
  categoria('jefes-de-hogar', 'Jefes de hogar'),
  categoria('mujeres-14-29', 'Mujeres de 14 a 29 años'),
  categoria('mujeres-30-64', 'Mujeres de 30 a 64 años'),
  categoria('varones-14-29', 'Varones de 14 a 29 años'),
  categoria('varones-30-64', 'Varones de 30 a 64 años'),
]

export const CAMPOS_POBLACION = {
  poblacionTotal: 'Población total 31 aglomerados urbanos',
  economicamenteActiva: 'Población económicamente activa',
  ocupada: 'Población ocupada',
  ocupadaInformal: 'Población con empleo informal',
  desocupada: 'Población desocupada',
  ocupadaDemandante: 'Población ocupada demandante de empleo',
  subocupada: 'Población subocupada',
}

export const CAMPOS_TASAS = {
  actividad: 'Actividad',
  empleo: 'Empleo',
  empleoFormal: 'Formal',
  empleoInformal: 'Informal',
  desocupacion: 'Desocupación abierta',
  ocupadosDemandantes: 'Ocupados demandantes de empleo',
  subocupacion: 'Subocupación',
  subocupacionDemandante: 'Subocupación demandante',
  subocupacionNoDemandante: 'Subocupación no demandante',
}

export const CAMPOS_PRESION = {
  desocupados: 'A- Desocupados abiertos',
  ocupadosDemandantes: 'B- Ocupados demandantes de empleo',
  subocupadosDemandantes: 'Subocupados demandantes',
  otrosOcupadosDemandantes: 'Otros ocupados demandantes',
  ocupadosNoDemandantesDisponibles: 'C- Ocupados no demandantes disponibles',
  subocupadosNoDemandantes: 'Subocupados no demandantes',
  otrosOcupadosNoDemandantesDisponibles:
    'Otros ocupados no demandantes disponibles',
  ocupadosNoDemandantesNiDisponibles:
    'D- Ocupados no demandantes ni disponibles',
  total: 'Presión sobre el mercado de trabajo (A+B+C)',
}

export const CATEGORIAS_INFORMALIDAD = [
  { campo: 'dependientes', id: 'dependientes', nombre: 'Dependientes' },
  {
    campo: 'asalariado',
    id: 'asalariado',
    nombre: 'Asalariado',
    padre: 'dependientes',
  },
  {
    campo: 'trabajadorFamiliarSinRemuneracion',
    id: 'trabajador-familiar-sin-remuneracion',
    nombre: 'Trabajador familiar sin remuneración',
    padre: 'dependientes',
  },
  { campo: 'independientes', id: 'independientes', nombre: 'Independientes' },
  { campo: 'patron', id: 'patron', nombre: 'Patrón', padre: 'independientes' },
  {
    campo: 'cuentaPropia',
    id: 'cuenta-propia',
    nombre: 'Cuenta propia',
    padre: 'independientes',
  },
]

export const SECTORES_INFORMALIDAD = [
  { campo: 'sectorFormal', id: 'sector-formal', nombre: 'Sector formal' },
  { campo: 'sectorInformal', id: 'sector-informal', nombre: 'Sector informal' },
  { campo: 'sectorHogares', id: 'sector-hogares', nombre: 'Sector hogares' },
  { campo: 'nsNrSector', id: 'ns-nr-sector', nombre: 'Ns/Nr sector' },
]
