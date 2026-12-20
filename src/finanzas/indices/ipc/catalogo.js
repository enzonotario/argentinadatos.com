export const TABLA_IPC = 'ipc_nacional'
export const TABLA_SALARIOS = 'indice_salarios'

export const ORDEN_IPC =
  'clasificador,nivel,codigo,descripcion,periodo,anio,mes,indicador,tipo_de_indicador,tipo_de_indicador_descripcion,region,unidad_de_medida'

export const ORDEN_SALARIOS =
  'clasificador,nivel,codigo,descripcion,periodo,anio,mes,indicador,tipo_de_indicador,tipo_de_indicador_descripcion,unidad_de_medida'

export const TIPOS_SERIE_IPC = ['Indice', 'v_m', 'v_ia', 'v_acum']

export const URL_PONDERADORES_IPC =
  'https://www.indec.gob.ar/ftp/cuadros/economia/ponderadores_ipc.xls'

export const URL_APERTURAS_IPC =
  'https://www.indec.gob.ar/ftp/cuadros/economia/sh_ipc_aperturas.xls'

export const URL_DIVISIONES_IPC =
  'https://www.indec.gob.ar/ftp/cuadros/economia/sh_ipc_divisiones.xls'

export const PAGINA_IPC = 'https://www.indec.gob.ar/Nivel4/Tema/3/5/31'

export const PAGINA_SALARIOS =
  'https://www.indec.gob.ar/indec/web/Nivel4-Tema-4-31-61'

export const METODOLOGIA_IPC_PDF =
  'https://www.indec.gob.ar/ftp/cuadros/economia/metodologia_ipc_nacional_2019.pdf'

export const METODOLOGIA_SALARIOS_PDF =
  'https://www.indec.gob.ar/ftp/cuadros/sociedad/cvs_metodologia.pdf'

export const FUENTE_IPC =
  'INDEC. Índice de precios al consumidor con cobertura nacional. Catálogo API-INDEC, tabla ipc_nacional.'

export const FUENTE_SALARIOS =
  'INDEC. Índice de salarios. Catálogo API-INDEC, tabla indice_salarios.'

export const METODOLOGIA_IPC =
  'El IPC usa base diciembre 2016 = 100. indice es el nivel del período; vm, via y vacum son variaciones porcentuales mensual, interanual y acumulada desde diciembre del año anterior. Las series cubren diciembre 2016 a la última publicación; las variaciones mensuales empiezan en enero 2017 y las interanuales en diciembre 2017. Un valor null indica que INDEC no publicó esa celda, por ejemplo abril de 2020. El total nacional solo incluye nivel general, divisiones COICOP, bienes, servicios, núcleo, regulados y estacionales. Grupos y clases se publican para las seis regiones; Mantenimiento y reparación de la vivienda y Equipos audiovisuales solo están en GBA. Los precios promedio de productos de la API no entran en estas series. Las ponderaciones son porcentajes de la canasta a diciembre de 2016: las de COICOP salen de ponderadores_ipc.xls y las de bienes, servicios, núcleo, regulados y estacionales de la hoja Ponderaciones de sh_ipc_aperturas.xls. INDEC no publica una columna nacional en esas tablas; ponderaciones.nacional es el promedio de las ponderaciones regionales ponderado por la importancia relativa de cada región en el total nacional, tomada de sh_ipc_divisiones.xls. Metodología INDEC n.º 32: https://www.indec.gob.ar/ftp/cuadros/economia/metodologia_ipc_nacional_2019.pdf'

export const METODOLOGIA_SALARIOS =
  'El índice de salarios usa base octubre 2016 = 100. Cada sector trae indice, vm, via y vacum. total y noRegistrado tienen índice desde octubre 2016; antes de esa fecha INDEC no publicó esos niveles. Los subsectores público nacional y provincial solo tienen variaciones, sin índice, y no forman parte de este contrato. Metodología INDEC n.º 16: https://www.indec.gob.ar/ftp/cuadros/sociedad/cvs_metodologia.pdf'

export const REGIONES_IPC = [
  { id: 'nacional', nombre: 'Nacional', fuente: 'Nacional' },
  { id: 'gba', nombre: 'Gran Buenos Aires', fuente: 'GBA' },
  { id: 'pampeana', nombre: 'Pampeana', fuente: 'Pampeana' },
  { id: 'noreste', nombre: 'Noreste', fuente: 'Noreste' },
  { id: 'noroeste', nombre: 'Noroeste', fuente: 'Noroeste' },
  { id: 'cuyo', nombre: 'Cuyo', fuente: 'Cuyo' },
  { id: 'patagonia', nombre: 'Patagonia', fuente: 'Patagonia' },
]

export const COLUMNAS_PONDERACION = {
  gba: 'GBA',
  pampeana: 'Pampeana',
  noreste: 'Noreste',
  noroeste: 'Noroeste',
  cuyo: 'Cuyo',
  patagonia: 'Patagonia',
}

export const SECTORES_SALARIOS = [
  { id: 'total', codigo: '0' },
  { id: 'registrado', codigo: '100' },
  { id: 'privadoRegistrado', codigo: '110' },
  { id: 'publico', codigo: '120' },
  { id: 'noRegistrado', codigo: '200' },
]

export const ORDEN_NIVEL = {
  'Nivel General': 0,
  Categoría: 1,
  División: 2,
  Grupo: 3,
  Clase: 4,
}
