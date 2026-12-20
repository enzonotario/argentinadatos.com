import * as XLSX from 'xlsx'

function libroDesdeHojas(hojas) {
  const libro = XLSX.utils.book_new()
  for (const [nombre, filas] of Object.entries(hojas)) {
    XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet(filas), nombre)
  }
  return XLSX.write(libro, { type: 'buffer', bookType: 'xls' })
}

const REGIONES = ['GBA', 'Pampeana', 'Noreste', 'Noroeste', 'Cuyo', 'Patagonia']

function filaRegional(region, producto, unidad, valores) {
  return [region, producto, unidad, ...valores]
}

export function libroPreciosPromedioFixture({
  omitirRegion,
  secretoPatagonia = false,
} = {}) {
  const encabezadoRegional = [
    [
      'Precios al consumidor de una selección de alimentos. Junio 2017-Noviembre 2017',
    ],
    [],
    [
      'Región',
      'Productos seleccionados',
      'Unidad de medida',
      'Año 2017',
      null,
      null,
    ],
    [null, null, null, 'Junio', 'Julio', 'Noviembre'],
    [null, null, null, 'Pesos', null, null],
    [],
  ]

  const productos = [
    ['Pan francés', 'kg', [38.64, 39.12, 40.24]],
    ['Carne picada común', 'kg', [72.2, 72.71, 73.83]],
  ]

  const filasRegionales = [...encabezadoRegional]
  for (const region of REGIONES) {
    if (region === omitirRegion) continue
    for (const [nombre, unidad, valores] of productos) {
      const celdas =
        secretoPatagonia &&
        region === 'Patagonia' &&
        nombre === 'Carne picada común'
          ? [valores[0], '///', valores[2]]
          : valores
      filasRegionales.push(filaRegional(region, nombre, unidad, celdas))
    }
  }
  filasRegionales.push([])
  filasRegionales.push([
    'Nota: se presentan precios promedio para un conjunto de bienes de la canasta.',
  ])

  const filasGba = [
    [
      'Precios al consumidor de una selección de alimentos para el Gran Buenos Aires (GBA). Abril 2016-Noviembre 2017',
    ],
    [],
    ['Variedad', 'Unidad de medida', 'Año 2016', null, 'Año 2017', null, null],
    [null, null, 'Abril', 'Mayo', 'Junio', 'Julio', 'Noviembre'],
    [null, null, 'Pesos', null, null, null, null],
    [],
    ['Pan francés tipo flauta', 'kg', 29.85, 30.85, 38.64, 39.12, 40.24],
    ['Carne picada común', 'kg', 60.68, 61.96, 72.2, 72.71, 73.83],
    ['Asado', 'kg', 100.3, 100.97, 101.39, 103.13, 112.72],
    ['Yerba mate', '500 g', 40.1, 40.5, 41.2, 41.8, 45.3],
    [],
    [
      '/// Dato que no corresponde presentar debido a la naturaleza de las cosas o del cálculo.',
    ],
  ]

  return libroDesdeHojas({
    Nacional: filasRegionales,
    GBA: filasGba,
  })
}
