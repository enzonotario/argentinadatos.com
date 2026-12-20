export const PAGINA_OPEX = 'https://www.indec.gob.ar/Nivel4/Tema/3/2/79'
export const PAGINA_OPEX_ALT =
  'https://www.indec.gob.ar/indec/web/Nivel4-Tema-3-2-79'

export const URL_OPEX_PROVINCIAS_FALLBACK =
  'https://www.indec.gob.ar/ftp/cuadros/economia/sh_opex_regiones_economicas_provincias_1993_2025.xls'
export const URL_OPEX_RUBROS_FALLBACK =
  'https://www.indec.gob.ar/ftp/cuadros/economia/sh_opex_regiones_economicas_grubros_1993_2025.xls'
export const URL_OPEX_PRODUCTOS_FALLBACK =
  'https://www.indec.gob.ar/ftp/cuadros/economia/sh_opex_principales_grubros_1993_2025.xls'
export const URL_OPEX_ANEXO_FALLBACK =
  'https://www.indec.gob.ar/ftp/cuadros/economia/opex_anexo_cuadros_02_09_26.xls'

export const PATRON_OPEX_PROVINCIAS =
  /sh_opex_regiones_economicas_provincias_[^"'?\s]+\.xls/i
export const PATRON_OPEX_RUBROS =
  /sh_opex_regiones_economicas_grubros_[^"'?\s]+\.xls/i
export const PATRON_OPEX_PRODUCTOS =
  /sh_opex_principales_grubros_[^"'?\s]+\.xls/i
export const PATRON_OPEX_ANEXO = /opex_anexo_cuadros_[^"'?\s]+\.xls/i

export const FUENTE_OPEX =
  'INDEC. Origen provincial de las exportaciones (OPEX). Cuadros sh_opex_regiones_economicas_provincias, sh_opex_regiones_economicas_grubros, sh_opex_principales_grubros y anexo semestral opex_anexo_cuadros.'

export const UNIDAD_OPEX = 'dólares estadounidenses'

export const METODOLOGIA_OPEX =
  'Las exportaciones están valuadas FOB, en dólares estadounidenses corrientes, no en millones. INDEC publica los cuadros OPEX en millones de USD; cada valor se multiplica por 1.000.000 y se redondea a dos decimales. provinciaId es el código INDEC/Georef de dos dígitos (02 Ciudad Autónoma de Buenos Aires, 06 Buenos Aires, …, 94 Tierra del Fuego). Las filas que no son provincia (total nacional, regiones económicas, extranjero y plataforma continental, indeterminado) usan provinciaId null y un campo tipo. El origen provincial asigna las exportaciones según el proceso productivo, no según la aduana de salida. Un valor null indica secreto estadístico (signo s). El signo - se interpreta como 0. provisorio: true marca los años o semestres que INDEC publica con asterisco. La serie anual cubre 1993 en adelante a partir de los cuadros históricos. La serie semestral cubre el primer semestre de cada año desde 2016, según el anexo vigente. Los destinos del anexo son el primer semestre de cada año publicado en las hojas OP-Zonas; algunas columnas son agregados (Mercosur, ASEAN, USMCA) que incluyen países también listados por separado. Los subrubros de productos son los principales que INDEC publica por provincia; el listado cambia con el tiempo y no suma necesariamente el total provincial cuando hay secreto estadístico. Fuente: https://www.indec.gob.ar/Nivel4/Tema/3/2/79'
