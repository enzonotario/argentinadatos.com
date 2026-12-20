export const TABLA_NOMENCLATURAS = 'comercio_exterior_nomenclaturas'
export const TABLA_EXPORTACION = 'comercio_exterior_exportacion_bienes'
export const TABLA_IMPORTACION = 'comercio_exterior_importacion_bienes'

export const ORDEN_NOMENCLATURAS = 'nombre_columna,codigo'
export const ORDEN_EXPORTACION =
  'Anio,Mes,Periodo,rubro_cod,subrubro_cod,pais_cod'
export const ORDEN_IMPORTACION =
  'Anio,Mes,Periodo,uso_economico_cod,gce_cod,pais_cod'

export const SELECT_EXPORTACION =
  'Anio,Mes,Periodo,rubro_cod,pais_cod,valor_FOB,valor_FOB_null'
export const SELECT_IMPORTACION =
  'Anio,Mes,Periodo,uso_economico_cod,pais_cod,valor_CIF,valor_CIF_null'

export const ANIO_INICIO = 1986
export const MESES_MENSUAL = 36
export const CONCURRENCIA_ANIOS = 6

export const PAGINA_COMERCIO_EXTERIOR =
  'https://www.indec.gob.ar/indec/web/Nivel4-Tema-3-2-40'
export const METODOLOGIA_COMERCIO_EXTERIOR_PDF =
  'https://www.indec.gob.ar/ftp/cuadros/economia/metodologia_comex.pdf'
export const URL_API_INDEC = 'https://api.indec.gob.ar/'

export const FUENTE_COMERCIO_EXTERIOR =
  'INDEC. Comercio exterior de bienes. Catálogo API-INDEC, tablas comercio_exterior_exportacion_bienes, comercio_exterior_importacion_bienes y comercio_exterior_nomenclaturas.'

export const UNIDAD_COMERCIO_EXTERIOR = 'dólares estadounidenses'

export const METODOLOGIA_COMERCIO_EXTERIOR =
  'Las exportaciones están valuadas FOB y las importaciones CIF, en dólares estadounidenses corrientes, no en millones. El saldo es exportaciones menos importaciones y mezcla esas dos valuaciones. Cada mes se suma el valor publicado por país; las celdas con secreto estadístico (signo s) llegan en null y no entran en la suma, así que un total puede quedar por debajo del publicado por INDEC. paisId es el código INDEC de país, que en la mayoría de los casos coincide con ISO 3166-1 alpha-2. iso2 e iso3 salen de una tabla propia; los códigos residuales de INDEC (territorios agrupados, resto, indeterminado, sin declarar, operaciones simplificadas, embajadas, mar territorial) quedan con iso nulo. La serie anual incluye todos los años completos y el año en curso marcado parcial: true con mesHasta. La serie mensual cubre solo los últimos 36 meses. Por país se publican el último año completo y el acumulado del año en curso, abiertos por gran rubro de exportación y uso económico de importación. Metodología INDEC n.º 26: https://www.indec.gob.ar/ftp/cuadros/economia/metodologia_comex.pdf'
