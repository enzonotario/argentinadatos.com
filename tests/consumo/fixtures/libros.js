import * as XLSX from 'xlsx'
import {
  CANALES,
  JURISDICCIONES_SUPERMERCADOS,
  MEDIOS_DE_PAGO,
  RUBROS_AUTOSERVICIOS,
  RUBROS_SUPERMERCADOS,
} from '@/consumo/catalogo.js'

function libroDesdeHojas(hojas) {
  const libro = XLSX.utils.book_new()
  for (const [nombre, filas] of Object.entries(hojas)) {
    XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet(filas), nombre)
  }
  return XLSX.write(libro, { type: 'buffer', bookType: 'xlsx' })
}

function valoresRubros(base, rubros, secreto = false) {
  return [
    Math.round(base),
    ...rubros.map((_, indice) =>
      secreto && indice === rubros.length - 1
        ? 's'
        : Math.round(base / (indice + 2)),
    ),
  ]
}

function encabezadoRubros(jurisdicciones, rubros) {
  const filaJurisdiccion = ['Período', 'Total del país']
  const filaNombres = [null, 'Total', ...rubros.map(item => item.nombre)]
  for (const jurisdiccion of jurisdicciones) {
    while (filaJurisdiccion.length < filaNombres.length) {
      filaJurisdiccion.push(null)
    }
    filaJurisdiccion.push(null, jurisdiccion.nombre)
    filaNombres.push(null, 'Total', ...rubros.map(item => item.nombre))
  }
  return { filaJurisdiccion, filaNombres }
}

function filaDatosRubros({
  serial,
  nacional,
  jurisdicciones,
  rubros,
  secretoCaba,
}) {
  const fila = [serial, ...valoresRubros(nacional, rubros)]
  for (const jurisdiccion of jurisdicciones) {
    const base = jurisdiccion.id === '02' ? nacional / 5 : nacional / 50
    fila.push(
      null,
      ...valoresRubros(base, rubros, secretoCaba && jurisdiccion.id === '02'),
    )
  }
  return fila
}

function encabezadoBocas(jurisdicciones) {
  const filaJurisdiccion = ['Período', 'Total del país']
  const filaNombres = [
    null,
    'Ventas totales',
    'Cantidad de bocas',
    'Ventas por boca',
    'Superficie del área de ventas',
  ]
  for (const jurisdiccion of jurisdicciones) {
    while (filaJurisdiccion.length < filaNombres.length) {
      filaJurisdiccion.push(null)
    }
    filaJurisdiccion.push(null, jurisdiccion.nombre)
    filaNombres.push(
      null,
      'Ventas totales',
      'Cantidad de bocas',
      'Ventas por boca',
      'Superficie del área de ventas',
    )
  }
  return { filaJurisdiccion, filaNombres }
}

export function libroSupermercadosFixture({
  omitirJurisdiccion = null,
  secretoRubroCaba = false,
} = {}) {
  const jurisdicciones = JURISDICCIONES_SUPERMERCADOS.filter(
    item => item.id !== omitirJurisdiccion,
  )
  const rubros = RUBROS_SUPERMERCADOS
  const { filaJurisdiccion, filaNombres } = encabezadoRubros(
    jurisdicciones,
    rubros,
  )
  const bocasEncabezado = encabezadoBocas(jurisdicciones)
  const meses = [
    {
      serial: 42736,
      corrientes: 27858.87208289,
      constantes: 27477.30766637,
      miles: 27858872,
    },
    {
      serial: 45901,
      corrientes: 1962425.184,
      constantes: 20762.0,
      miles: 1962425184,
    },
    {
      serial: 46266,
      corrientes: 2453750.417411711,
      constantes: 20143.4417869,
      miles: 2453750417,
    },
  ]

  const cuadro3 = [
    ['Ventas totales'],
    [],
    ['Período', 'Ventas totales'],
    [null, 'a precios corrientes', 'a precios constantes'],
    [null, 'Millones de pesos'],
    [],
    ...meses.map(mes => [mes.serial, mes.corrientes, mes.constantes]),
  ]

  const cuadro4 = [
    ['Canal y medios'],
    [],
    [],
    [
      'Período',
      'Ventas totales',
      null,
      'Canal de venta',
      null,
      null,
      'Medio de pago',
    ],
    [
      null,
      null,
      null,
      CANALES[0].nombre,
      CANALES[1].nombre,
      null,
      ...MEDIOS_DE_PAGO.map(item => item.nombre),
    ],
    [null, 'Miles de pesos'],
    [],
    [
      42736,
      27858872,
      null,
      27591730,
      267142,
      null,
      10230100,
      6864575,
      9047205,
      1716991,
    ],
    [
      45901,
      1962425184,
      null,
      1900000000,
      62425184,
      null,
      300000000,
      400000000,
      800000000,
      462425184,
    ],
    [
      46266,
      2453750417,
      null,
      2372446944,
      81303473,
      null,
      430720083,
      593212819,
      997566034,
      432251482,
    ],
  ]

  const cuadro5 = [
    ['Rubros'],
    [],
    filaJurisdiccion,
    filaNombres,
    [null, 'Miles de pesos'],
    [],
    ...meses.map(mes =>
      filaDatosRubros({
        serial: mes.serial,
        nacional: mes.miles,
        jurisdicciones,
        rubros,
        secretoCaba: secretoRubroCaba,
      }),
    ),
  ]

  const cuadro6 = [
    ['Bocas'],
    [],
    bocasEncabezado.filaJurisdiccion,
    bocasEncabezado.filaNombres,
    [null, 'Miles de pesos', 'Unidades', 'Miles de pesos', 'm2'],
    [],
    ...meses.map(mes => {
      const fila = [mes.serial, mes.miles, 3000, 1, 3300000]
      for (const jurisdiccion of jurisdicciones) {
        fila.push(
          null,
          jurisdiccion.id === '02' && mes.serial === 46266 ? 442546963 : 1000,
          jurisdiccion.id === '02' && mes.serial === 46266 ? 938 : 10,
          1,
          jurisdiccion.id === '02' && mes.serial === 46266 ? 452676 : 1000,
        )
      }
      return fila
    }),
  ]

  return libroDesdeHojas({
    Índice: [['Índice']],
    'Cuadro 3.': cuadro3,
    'Cuadro 4.': cuadro4,
    'Cuadro 5.': cuadro5,
    'Cuadro 6.': cuadro6,
  })
}

export function libroAutoserviciosFixture({ canalSecreto = false } = {}) {
  const rubros = RUBROS_AUTOSERVICIOS
  const { filaJurisdiccion, filaNombres } = encabezadoRubros([], rubros)
  const cuadro3 = [
    ['Ventas totales'],
    [],
    ['Período', 'Ventas totales'],
    [null, 'a precios corrientes', 'a precios constantes'],
    [null, 'Millones de pesos'],
    [],
    [42736, 4094.514671729, 4030.013224234],
    [46266, 371934.29137812, 3125.857631307],
  ]
  const cuadro4 = [
    ['Canal y medios'],
    [],
    ['Período', 'Ventas totales', 'Canal de venta', null, 'Medio de pago'],
    [
      null,
      null,
      CANALES[0].nombre,
      CANALES[1].nombre,
      ...MEDIOS_DE_PAGO.map(item => item.nombre),
    ],
    [null, 'Miles de pesos'],
    [],
    [42736, 4094515, 4077770, 16745, 2483180, 684959, 531567, 394809],
    [
      46266,
      371934291,
      canalSecreto ? 's' : 360000000,
      canalSecreto ? 's' : 11934291,
      93397735,
      58717932,
      94825492,
      124993133,
    ],
  ]
  const cuadro5 = [
    ['Rubros'],
    [],
    filaJurisdiccion,
    filaNombres,
    [null, 'Miles de pesos'],
    [],
    [42736, ...valoresRubros(4094515, rubros)],
    [46266, ...valoresRubros(371934291, rubros)],
  ]

  return libroDesdeHojas({
    Índice: [['Índice']],
    'Cuadro 3.': cuadro3,
    'Cuadro 4.': cuadro4,
    'Cuadro 5.': cuadro5,
    'Cuadro 6.': [['Bocas']],
  })
}
