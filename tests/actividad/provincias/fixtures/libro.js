import * as XLSX from 'xlsx'

function libroDesdeHojas(hojas) {
  const libro = XLSX.utils.book_new()
  for (const [nombre, filas] of Object.entries(hojas)) {
    XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet(filas), nombre)
  }
  return XLSX.write(libro, { type: 'buffer', bookType: 'xlsx' })
}

const ENCABEZADO = [
  'jur_nombre',
  'jur_id',
  'sector_nombre',
  'sector_id',
  'rama_nombre',
  'rama_id',
  'periodo',
  'valor',
  'nota',
]

function filasJurisdiccion(jurNombre, jurId, valores) {
  const filas = []
  for (const item of valores) {
    filas.push([
      jurNombre,
      jurId,
      item.sector,
      item.sectorId,
      item.rama,
      item.ramaId,
      item.anio,
      item.valor,
      item.nota,
    ])
  }
  return filas
}

export function libroCepalFixture({
  actualizacion = 'Actualización preliminar 2025',
} = {}) {
  const series = [
    {
      jurNombre: 'CABA',
      jurId: 2,
      datos: [
        { anio: 2004, a1: 10, d1: 20, nota: '-' },
        { anio: 2024, a1: 12, d1: 22, nota: 'Datos provisorios' },
        { anio: 2025, a1: 13, d1: 23, nota: 'Datos preliminares' },
      ],
    },
    {
      jurNombre: 'Buenos Aires',
      jurId: 6,
      datos: [
        { anio: 2004, a1: 30, d1: 40, nota: '-' },
        { anio: 2024, a1: 33, d1: 44, nota: 'Datos provisorios' },
        { anio: 2025, a1: 36, d1: 48, nota: 'Datos preliminares' },
      ],
    },
    {
      jurNombre: 'No distribuido',
      jurId: 99,
      datos: [
        { anio: 2004, a1: 1, d1: 1, nota: '-' },
        { anio: 2024, a1: 1, d1: 1, nota: 'Datos provisorios' },
        { anio: 2025, a1: 1, d1: 1, nota: 'Datos preliminares' },
      ],
    },
  ]

  const datos = [ENCABEZADO]
  for (const serie of series) {
    const valores = []
    for (const item of serie.datos) {
      valores.push(
        {
          sector: 'Agricultura, ganadería, caza y silvicultura',
          sectorId: 'A',
          rama: 'Agricultura, ganaderia, caza y servicios conexos',
          ramaId: 'A1',
          anio: item.anio,
          valor: item.a1,
          nota: item.nota,
        },
        {
          sector: 'Industria manufacturera',
          sectorId: 'D',
          rama: 'Elaboración de productos alimenticios y bebidas',
          ramaId: 'D1',
          anio: item.anio,
          valor: item.d1,
          nota: item.nota,
        },
      )
    }
    datos.push(...filasJurisdiccion(serie.jurNombre, serie.jurId, valores))
  }

  return libroDesdeHojas({
    Portada: [
      [null, 'Comisión Económica para América Latina y el Caribe (CEPAL)'],
      [
        null,
        `Distribución geográfica del valor agregado bruto de la Argentina base 2004: ${actualizacion}`,
      ],
    ],
    Datos: datos,
  })
}

export function totalesFixture() {
  return {
    2004: { caba: 30, ba: 70, nd: 2, total: 102 },
    2024: { caba: 34, ba: 77, nd: 2, total: 113 },
    2025: { caba: 36, ba: 84, nd: 2, total: 122 },
  }
}
