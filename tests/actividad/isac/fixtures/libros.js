import * as XLSX from 'xlsx'
import { PAGINA_ISAC } from '@/actividad/isac/catalogo.js'

function libroDesdeHojas(hojas) {
  const libro = XLSX.utils.book_new()
  for (const [nombre, filas] of Object.entries(hojas)) {
    XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet(filas), nombre)
  }
  return XLSX.write(libro, { type: 'buffer', bookType: 'xls' })
}

export function htmlPaginaIsacFixture() {
  return `
    <a href="../../ftp/cuadros/economia/sh_isac_2025.xls">2025</a>
    <a href="/ftp/cuadros/economia/sh_isac_2026.xls">2026</a>
    <a href="${PAGINA_ISAC}">ISAC</a>
  `
}

export function libroIsacFixture() {
  return libroDesdeHojas({
    'Cuadro 1': [
      [
        'Cuadro 1. Indicador sintético de la actividad de la construcción (ISAC)',
      ],
      [],
      [
        'Período',
        '',
        'Serie original',
        '',
        '',
        '',
        'Serie desestacionalizada (1)',
        '',
        '',
        'Serie tendencia-ciclo',
        '',
      ],
      [
        '',
        '',
        'ISAC nivel general',
        'Variación porcentual',
        '',
        '',
        'ISAC nivel general',
        'Variación porcentual respecto al mes anterior',
        '',
        'ISAC nivel general',
        '',
      ],
      [
        '',
        '',
        '',
        'respecto al mismo mes del año anterior',
        'acumulada del año',
        '',
        '',
        '',
        '',
        '',
        '',
      ],
      [
        '',
        '',
        'Números índice',
        '%',
        '',
        '',
        'Números índice',
        '%',
        '',
        'Números índice',
        '%',
      ],
      [
        2012,
        'Enero',
        169.9,
        '///',
        '///',
        '',
        181.96,
        '///',
        '',
        175.17,
        '///',
      ],
      [
        '',
        'Febrero',
        151.77,
        '///',
        '///',
        '',
        170.75,
        -6.16,
        '',
        174.61,
        -0.32,
      ],
      [2013, 'Enero', 180.1, 6.0, 6.0, '', 185.2, 1.1, '', 176.4, 0.4],
      [
        2026,
        'Octubre',
        163.09007253459052,
        -3.1501451970526233,
        0.8,
        '',
        146.369036253404,
        -4.329793408413563,
        '',
        145.417876846101,
        0.01,
      ],
      [
        '(1) Para una interpretación integral de los resultados de la serie desestacionalizada',
      ],
      ['Fuente: INDEC.'],
    ],
    'Cuadro 2.1': [
      [
        'Cuadro 2.1. Insumos para la construcción. Serie original, números índice',
      ],
      [],
      ['Período', '', 'Cemento portland', 'Hormigón elaborado', 'Resto (1)'],
      [],
      [2012, 'Enero', 170.37, 242.51, 139.98],
      ['', 'Febrero', 151.05, 211.63, 120.66],
      [2013, 'Enero', 175.2, 230.4, 141.1],
      [
        2026,
        'Octubre',
        173.74270163285502,
        215.4309759932731,
        164.73681184719857,
      ],
      ['Fuente: INDEC.'],
    ],
    'Cuadro 2.2': [
      [
        'Cuadro 2.2. Insumos para la construcción. Serie original, variación interanual',
      ],
      [],
      ['Período', '', 'Cemento portland', 'Hormigón elaborado', 'Resto (1)'],
      ['', '', '%', '', ''],
      [2012, 'Enero', '///', '///', '///'],
      ['', 'Febrero', '///', '///', '///'],
      [2013, 'Enero', 2.8, -5.0, 0.8],
      [
        2026,
        'Octubre',
        -9.349402915408545,
        -6.487966425872149,
        19.03961238485108,
      ],
      [
        '(1) Incluye grifería, tubos de acero sin costura y vidrio plano para la construcción.',
      ],
      ['Fuente: INDEC.'],
    ],
  })
}
