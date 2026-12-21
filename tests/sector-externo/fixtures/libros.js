import * as XLSX from 'xlsx'

function libroDesdeHojas(hojas) {
  const libro = XLSX.utils.book_new()
  for (const [nombre, filas] of Object.entries(hojas)) {
    XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet(filas), nombre)
  }
  return XLSX.write(libro, { type: 'buffer', bookType: 'xls' })
}

export function htmlPaginaSectorExternoFixture({
  cin = 'cin_II_2026.xls',
} = {}) {
  return `
    <a href="/ftp/cuadros/economia/cin_I_2026.xls">I 2026</a>
    <a href="/ftp/cuadros/economia/${cin}">vigente</a>
    <a href="/ftp/cuadros/economia/BOP.xml">sdmx</a>
  `
}

export function libroCinFixture() {
  return libroDesdeHojas({
    'Cuadro 1': [
      ['Cuadro 1: Resumen de balanza de pagos'],
      ['-En millones de dólares-'],
      [],
      ['', 'Año y trimestre'],
      ['', '2025T4*', 'TOTAL', '2026T1*', '2026T2*'],
      [],
      ['1. Cuenta corriente', 100, 100, -2411.087, 2213.981],
      ['1.A Bienes y servicios', 50, 50, 10, 20],
      ['1.A.a Bienes', 40, 40, 6339.467, 9293.031],
      ['1.A.b Servicios', 10, 10, -4038.972, -2102.304],
      ['1.B Ingreso primario ', 20, 20, -5366.288, -6032.2],
      ['1.C.  Ingreso secundario ', 30, 30, 654.706, 1055.454],
      ['2. Cuenta de capital', 1, 1, 64.286, 35.859],
      ['3. Cuenta financiera', 80, 80, -2399.495, 2541.79],
      ['3.5 Activos de reserva', 5, 5, 10.584, 3703.211],
      ['Errores y omisiones netos', -21, -21, -52.694, 291.95],
      ['Fuente: INDEC y BCRA.'],
    ],
    'Cuadro 4': [
      ['Cuadro 4: Detalle cuenta corriente: Servicios'],
      ['-En millones de dólares-'],
      [],
      ['', 'Año y trimestre'],
      ['', '2025T4*', 'TOTAL', '2026T1*', '2026T2*'],
      [],
      ['Saldo del comercio de servicios', 10, 10, -4038.972, -2102.304],
      ['1.A.b.3 Transporte', -2, -2, -800, -882.982],
      ['1.A.b.4 Viajes', 12, 12, -3000, -1229.306],
      [],
      ['INGRESOS SERVICIOS'],
      ['Transporte', 8, 8, 100, 120],
      ['Viajes', 20, 20, 200, 180],
      [],
      ['EGRESOS SERVICIOS'],
      ['Transporte', 10, 10, 900, 1002.982],
      ['Viajes', 8, 8, 3200, 1409.306],
      ['Fuente: INDEC.'],
    ],
    'Cuadro 15': [
      ['Cuadro 15: Posición de Inversión Internacional neta'],
      ['-En millones de dólares-'],
      [],
      ['', 'Año'],
      ['', 2015, '2026T1*', '2026T2*'],
      [],
      [
        'B90. POSICIÓN DE INVERSIÓN INTERNACIONAL NETA (A-P)',
        40000,
        30000,
        33859.886,
      ],
      ['A. ACTIVOS', 300000, 500000, 516935.609],
      ['P. PASIVOS', 260000, 470000, 483075.723],
    ],
    'Cuadro 23': [
      ['Cuadro 23: Deuda externa bruta total'],
      ['-Saldos en millones de dólares-'],
      [],
      ['', 'Año y trimestre'],
      ['', '2025T4*', '2026T1*', '2026T2*'],
      [],
      ['Saldo deuda extrena bruta', 319521.708, 323131.428, 327855.333],
      ['Gobierno general', 170000, 175000, 181113.291],
      ['A corto plazo', 1, 1, 1],
      ['Banco central', 30000, 31000, 33226.497],
      [
        'Sociedades captadoras de depósito, excepto el banco central',
        5000,
        5200,
        5606.008,
      ],
      ['Otros sectores', 70000, 68000, 56840.749],
      ['Otras sociedades financieras', 1500, 1600, 1666.209],
      [
        'Inversión directa: Crédito entre empresas',
        44521.708,
        43931.428,
        51068.788,
      ],
      ['Fuente: INDEC.'],
    ],
  })
}
