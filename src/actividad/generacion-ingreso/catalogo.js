export const PAGINA_CGI = 'https://www.indec.gob.ar/Nivel4/Tema/3/9/49'
export const URL_BASE_CGI = 'https://www.indec.gob.ar/ftp/cuadros/economia'
export const PATRON_CGI = /serie_cgi_(\d{2})_(\d{2})\.xls/i
export const MESES_CGI = [10, 7, 4, 1]

export const FUENTE_CGI =
  'INDEC. Dirección Nacional de Cuentas Nacionales. Cuenta de generación del ingreso e insumo de mano de obra.'

export const METODOLOGIA_CGI =
  'Serie trimestral nacional desde 2016-T1 por sector de actividad económica. Se omiten las columnas anuales. Los puestos de trabajo están en miles y las horas trabajadas en miles de horas anualizadas. El valor agregado bruto a precios básicos (vab) y sus componentes están en millones de pesos corrientes; participacion expresa cada componente como porcentaje del vab. Los sectores M y N se abren en sus partes pública y privada, que ya están incluidas en el sector padre. sin-distribuir solo aparece en ingresos y reparte montos no asignados a un sector entre otros impuestos netos de subsidios y el excedente de explotación bruto. Un valor null indica que INDEC marca la celda como no aplicable ("///"). El estado de cada año (definitivo, provisorio o preliminar) sale de las notas del libro.'

export const HOJAS_PUESTOS = {
  puestos: 'Puestos',
  asalariadosRegistrados: 'Puestos AR',
  asalariadosNoRegistrados: 'Puestos ANR',
  noAsalariados: 'Puestos NA',
  horas: 'Horas',
  horasAsalariadosRegistrados: 'Horas AR',
  horasAsalariadosNoRegistrados: 'Horas ANR',
  horasNoAsalariados: 'Horas NA',
}

export const HOJAS_INGRESOS = {
  vab: 'VAB_pb',
  remuneracionAsalariados: 'RTA',
  ingresoMixtoBruto: 'IBM',
  otrosImpuestosNetos: 'T-S',
  excedenteExplotacionBruto: 'EEB',
}

export const HOJAS_PARTICIPACION = {
  remuneracionAsalariados: 'RTA pp',
  ingresoMixtoBruto: 'IBM pp',
  otrosImpuestosNetos: 'T-S pp',
  excedenteExplotacionBruto: 'EEB pp',
}

export const UNIDADES_CGI = {
  puestos: 'miles de puestos de trabajo',
  horas: 'miles de horas anualizadas',
  ingresos: 'millones de pesos corrientes',
  participacion: 'porcentaje del vab',
}

function sector(id, nombre, nombreCorto, extra = {}) {
  return { id, nombre, nombreCorto, tipo: 'sector', padre: null, ...extra }
}

export const SECTORES_CGI = [
  sector('total', 'Total general', 'Total general', { tipo: 'total' }),
  sector('sector-publico', 'Total sector público', 'Sector público', {
    tipo: 'total',
  }),
  sector(
    'excluido-sector-publico',
    'Total excluido sector público',
    'Excluido sector público',
    { tipo: 'total' },
  ),
  sector('A', 'Agricultura, ganadería, caza y silvicultura', 'Agricultura'),
  sector('B', 'Pesca', 'Pesca'),
  sector('C', 'Explotación de minas y canteras', 'Minas y canteras'),
  sector('D', 'Industria manufacturera', 'Industria'),
  sector('E', 'Electricidad, gas y agua', 'Electricidad, gas y agua'),
  sector('F', 'Construcción', 'Construcción'),
  sector('G', 'Comercio mayorista, minorista y reparaciones', 'Comercio'),
  sector('H', 'Hoteles y restaurantes', 'Hoteles y restaurantes'),
  sector(
    'I',
    'Transporte, almacenamiento y comunicaciones',
    'Transporte y comunicaciones',
  ),
  sector('J', 'Intermediación financiera', 'Intermediación financiera'),
  sector(
    'K',
    'Actividades inmobiliarias, empresariales y de alquiler',
    'Inmobiliarias y empresariales',
  ),
  sector(
    'L',
    'Administración pública y defensa; planes de seguridad social de afiliación obligatoria',
    'Administración pública',
  ),
  sector('M', 'Enseñanza', 'Enseñanza'),
  sector('M-publica', 'Enseñanza pública', 'Enseñanza pública', {
    tipo: 'subsector',
    padre: 'M',
  }),
  sector('M-privada', 'Enseñanza privada', 'Enseñanza privada', {
    tipo: 'subsector',
    padre: 'M',
  }),
  sector('N', 'Servicios sociales y de salud', 'Salud'),
  sector(
    'N-publica',
    'Servicios sociales y de salud públicos',
    'Salud pública',
    {
      tipo: 'subsector',
      padre: 'N',
    },
  ),
  sector(
    'N-privada',
    'Servicios sociales y de salud privados',
    'Salud privada',
    {
      tipo: 'subsector',
      padre: 'N',
    },
  ),
  sector(
    'O',
    'Otras actividades de servicios comunitarias, sociales y personales',
    'Otros servicios',
  ),
  sector('P', 'Hogares privados con servicio doméstico', 'Servicio doméstico'),
  sector('sin-distribuir', 'Sin distribuir', 'Sin distribuir', {
    tipo: 'residual',
  }),
]
