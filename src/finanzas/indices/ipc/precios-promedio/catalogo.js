import { PAGINA_IPC, REGIONES_IPC } from '@/finanzas/indices/ipc/catalogo.js'

export const URL_PRECIOS_PROMEDIO_IPC =
  'https://www.indec.gob.ar/ftp/cuadros/economia/sh_ipc_precios_promedio.xls'

export const PAGINA_PRECIOS_PROMEDIO_IPC = PAGINA_IPC

export const HOJA_PRECIOS_REGIONALES = 'Nacional'
export const HOJA_PRECIOS_GBA = 'GBA'

export const REGIONES_PRECIOS_PROMEDIO = REGIONES_IPC.filter(
  region => region.id !== 'nacional',
)

export const FUENTE_PRECIOS_PROMEDIO =
  'INDEC. Precios al consumidor de una selección de alimentos, bebidas y otros artículos de la canasta del IPC. sh_ipc_precios_promedio.xls.'

export const METODOLOGIA_PRECIOS_PROMEDIO =
  'precio es el precio promedio mensual en pesos de la unidad publicada por INDEC. La hoja regional cubre las seis regiones del IPC desde 2017-06 con 14 productos; la hoja GBA cubre el Gran Buenos Aires desde 2016-04 con un listado más amplio. Cuando un producto está en ambas hojas, el id y el nombre salen de la hoja regional y la serie de GBA usa los valores regionales desde 2017-06, redondeados a dos decimales, más el tramo 2016-04 a 2017-05 de la hoja GBA. Un valor null indica que INDEC no publicó esa celda (signo ///), por ejemplo marzo de 2020 en algunos productos de Patagonia. INDEC advierte que la comparación de precios entre regiones puede no ser válida porque las especificaciones no están armonizadas. rubro es el id de la clase o grupo COICOP del IPC cuando el mapeo es evidente. Fuente: https://www.indec.gob.ar/ftp/cuadros/economia/sh_ipc_precios_promedio.xls'

export const ALIAS_PRODUCTO_GBA = {
  'pan frances tipo flauta': 'pan-frances',
  'harina de trigo comun 000': 'harina-de-trigo-comun',
  'leche fresca entera en sachet': 'leche-fresca-entera-sachet',
}

export const RUBRO_POR_PRODUCTO = {
  'pan-frances': 'coicop-argentina-2019-01-1-1',
  'pan-de-mesa': 'coicop-argentina-2019-01-1-1',
  'galletitas-dulces-envasadas-sin-relleno': 'coicop-argentina-2019-01-1-1',
  'galletitas-de-agua-envasadas': 'coicop-argentina-2019-01-1-1',
  'harina-de-trigo-comun': 'coicop-argentina-2019-01-1-1',
  'arroz-blanco-simple': 'coicop-argentina-2019-01-1-1',
  'fideos-secos-tipo-guisero': 'coicop-argentina-2019-01-1-1',
  asado: 'coicop-argentina-2019-01-1-2',
  'carne-picada-comun': 'coicop-argentina-2019-01-1-2',
  paleta: 'coicop-argentina-2019-01-1-2',
  cuadril: 'coicop-argentina-2019-01-1-2',
  nalga: 'coicop-argentina-2019-01-1-2',
  'hamburguesas-congeladas': 'coicop-argentina-2019-01-1-2',
  'pollo-entero': 'coicop-argentina-2019-01-1-2',
  'filet-de-merluza-fresco': 'coicop-argentina-2019-01-1',
  'salchicha-tipo-viena': 'coicop-argentina-2019-01-1-2',
  'jamon-cocido': 'coicop-argentina-2019-01-1-2',
  salchichon: 'coicop-argentina-2019-01-1-2',
  salame: 'coicop-argentina-2019-01-1-2',
  'aceite-de-girasol': 'coicop-argentina-2019-01-1-5',
  manteca: 'coicop-argentina-2019-01-1-5',
  'leche-fresca-entera-sachet': 'coicop-argentina-2019-01-1-4',
  'leche-en-polvo-entera': 'coicop-argentina-2019-01-1-4',
  'queso-cremoso': 'coicop-argentina-2019-01-1-4',
  'queso-pategras': 'coicop-argentina-2019-01-1-4',
  'queso-sardo': 'coicop-argentina-2019-01-1-4',
  'yogur-firme': 'coicop-argentina-2019-01-1-4',
  'huevos-de-gallina': 'coicop-argentina-2019-01-1-4',
  'dulce-de-leche': 'coicop-argentina-2019-01-1-8',
  azucar: 'coicop-argentina-2019-01-1-8',
  'polvo-para-flan': 'coicop-argentina-2019-01-1-8',
  'manzana-deliciosa': 'coicop-argentina-2019-01-1-6',
  limon: 'coicop-argentina-2019-01-1-6',
  naranja: 'coicop-argentina-2019-01-1-6',
  banana: 'coicop-argentina-2019-01-1-6',
  papa: 'coicop-argentina-2019-01-1-7',
  batata: 'coicop-argentina-2019-01-1-7',
  cebolla: 'coicop-argentina-2019-01-1-7',
  lechuga: 'coicop-argentina-2019-01-1-7',
  'tomate-redondo': 'coicop-argentina-2019-01-1-7',
  'zapallo-anco': 'coicop-argentina-2019-01-1-7',
  'tomate-entero-en-conserva': 'coicop-argentina-2019-01-1-7',
  'arvejas-secas-remojadas': 'coicop-argentina-2019-01-1-7',
  'sal-fina': 'coicop-argentina-2019-01-1',
  'cafe-molido': 'coicop-argentina-2019-01-2-1',
  'yerba-mate': 'coicop-argentina-2019-01-2-1',
  'gaseosa-base-cola': 'coicop-argentina-2019-01-2-2',
  'agua-sin-gas': 'coicop-argentina-2019-01-2-2',
  'cerveza-en-botella': 'coicop-argentina-2019-02-1',
  'vino-comun': 'coicop-argentina-2019-02-1',
  'detergente-liquido': 'coicop-argentina-2019-05-6',
  lavandina: 'coicop-argentina-2019-05-6',
  'jabon-en-polvo-para-ropa': 'coicop-argentina-2019-05-6',
  'jabon-en-pan': 'coicop-argentina-2019-05-6',
  algodon: 'coicop-argentina-2019-06-1',
  'jabon-de-tocador': 'coicop-argentina-2019-12-1',
  champu: 'coicop-argentina-2019-12-1',
  desodorante: 'coicop-argentina-2019-12-1',
  'panales-descartables': 'coicop-argentina-2019-12-1',
}
