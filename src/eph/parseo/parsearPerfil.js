import {
  CAMPOS_POBLACION,
  CAMPOS_PRESION,
  CAMPOS_TASAS,
  CATEGORIAS_INFORMALIDAD,
  DIMENSIONES_DESOCUPADOS,
  DIMENSIONES_OCUPADOS,
  GRUPOS_PERFIL,
} from '@/eph/catalogoPerfil.js'
import { limpiarNombreCuadro } from '@/eph/normalizacion/areas.js'
import { columnasTrimestreEstrictas } from '@/eph/parseo/columnasTrimestre.js'
import { hojaPorNombre, leerLibroEph } from '@/eph/parseo/hojas.js'
import {
  claveCelda,
  claveNombreCuadro,
  esNoDisponible,
  tasaCuadro,
  textoCelda,
} from '@/eph/parseo/valores.js'

export function valorPerfil(valor, contexto = 'cell') {
  const texto = textoCelda(valor)
  // INDEC's conventional sign "-" stands for absolute zero.
  if (texto === '-') return 0
  if (esNoDisponible(valor)) return null
  if (typeof valor === 'number') return tasaCuadro(valor)

  // Some population cells are stored as text with a dot thousands separator.
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(texto)) {
    return tasaCuadro(Number(texto.replace(/\./g, '').replace(',', '.')))
  }
  if (/^-?\d+([.,]\d+)?$/.test(texto)) return tasaCuadro(texto)
  throw new Error(`Unexpected value "${texto}" in ${contexto}`)
}

function esPie(texto) {
  const clave = claveCelda(texto)
  return (
    /^\(\d+\)/.test(texto) ||
    clave.startsWith('fuente') ||
    clave.startsWith('nota')
  )
}

function indiceEtiquetas(entradas) {
  const indice = new Map()
  for (const [id, etiquetas] of entradas) {
    for (const etiqueta of [].concat(etiquetas)) {
      indice.set(claveNombreCuadro(etiqueta), id)
    }
  }
  return indice
}

function abrirCuadro(libro, numero) {
  const etiqueta = `Cuadro ${numero}`
  const { filas } = hojaPorNombre(libro, etiqueta)
  const { columnas, indiceTrimestre } = columnasTrimestreEstrictas(
    filas,
    etiqueta,
  )
  const cuerpo = []
  const notas = []
  let enPie = false
  for (const fila of filas.slice(indiceTrimestre + 1)) {
    const texto = textoCelda(fila?.[0])
    if (!texto) continue
    if (esPie(texto)) enPie = true
    if (enPie) {
      if (!claveCelda(texto).startsWith('fuente')) notas.push(texto)
      continue
    }
    cuerpo.push({ texto, clave: claveNombreCuadro(texto), fila })
  }
  return { numero, etiqueta, columnas, cuerpo, notas }
}

// Resolves every body row inside the block opened by the latest heading.
// bloques: [{ id, encabezado: [labels], filas: [[id, labels]], ignorar: [labels] }]
function resolverBloques(cuadro, bloques, { ignorar = [] } = {}) {
  const globales = new Set(ignorar.map(claveNombreCuadro))
  const encabezados = new Map()
  const preparados = bloques.map(bloque => {
    const item = {
      ...bloque,
      indice: indiceEtiquetas(bloque.filas),
      ignoradas: new Set((bloque.ignorar || []).map(claveNombreCuadro)),
    }
    for (const encabezado of [].concat(bloque.encabezado || [])) {
      encabezados.set(claveNombreCuadro(encabezado), item)
    }
    return item
  })

  let actual = preparados.find(bloque => !bloque.encabezado) || null
  const valores = new Map()

  for (const { texto, clave, fila } of cuadro.cuerpo) {
    const encabezado = encabezados.get(clave)
    if (encabezado) {
      actual = encabezado
      if (encabezado.campoEncabezado) {
        guardar(cuadro, valores, actual.id, encabezado.campoEncabezado, fila)
      }
      continue
    }
    if (globales.has(clave) || actual?.ignoradas.has(clave)) continue

    const id = actual?.indice.get(clave)
    if (!id) {
      throw new Error(
        `${cuadro.etiqueta}: unknown row "${texto}" in block ${actual?.id || '(none)'}`,
      )
    }
    guardar(cuadro, valores, actual.id, id, fila)
  }

  for (const bloque of preparados) {
    const esperados = bloque.filas.map(([id]) => id)
    if (bloque.campoEncabezado) esperados.push(bloque.campoEncabezado)
    for (const id of esperados) {
      if (!valores.has(`${bloque.id}|${id}`)) {
        throw new Error(`${cuadro.etiqueta}: missing row ${bloque.id}/${id}`)
      }
    }
  }

  return {
    valor(bloque, id, periodo) {
      return valores.get(`${bloque}|${id}`)?.get(periodo) ?? null
    },
  }
}

function guardar(cuadro, valores, bloque, id, fila) {
  const clave = `${bloque}|${id}`
  if (valores.has(clave)) {
    throw new Error(`${cuadro.etiqueta}: duplicated row ${bloque}/${id}`)
  }
  const serie = new Map()
  for (const columna of cuadro.columnas) {
    serie.set(
      columna.periodo,
      valorPerfil(
        fila[columna.indice],
        `${cuadro.etiqueta} ${bloque}/${id} ${columna.periodo}`,
      ),
    )
  }
  valores.set(clave, serie)
}

function exigirMismosPeriodos(cuadros) {
  const referencia = cuadros[0].columnas.map(c => c.periodo).join(',')
  for (const cuadro of cuadros.slice(1)) {
    if (cuadro.columnas.map(c => c.periodo).join(',') !== referencia) {
      throw new Error(
        `${cuadro.etiqueta} periods differ from ${cuadros[0].etiqueta}`,
      )
    }
  }
  return cuadros[0].columnas.map(({ periodo, anio, trimestre }) => ({
    periodo,
    anio,
    trimestre,
  }))
}

function campos(lector, bloque, definicion, periodo) {
  const nombres = Array.isArray(definicion)
    ? definicion
    : Object.keys(definicion)
  return Object.fromEntries(
    nombres.map(campo => [campo, lector.valor(bloque, campo, periodo)]),
  )
}

function bloquePlano(definicion, ignorar = []) {
  return [{ id: 'tabla', filas: Object.entries(definicion), ignorar }]
}

const TASAS_RESUMEN = [
  'Tasa de actividad',
  'Tasa de empleo',
  'Tasa de informalidad',
  'Tasa de desocupación',
  'Tasa de ocupados demandantes de empleo',
  'Tasa de subocupación',
  'Tasa de subocupación demandante',
  'Tasa de subocupación no demandante',
]

function leerResumen(cuadro) {
  const grupos = GRUPOS_PERFIL.map(grupo => [grupo.id, grupo.etiquetas])
  const subtitulo = ['Tasas específicas para la población de 14 años y más']
  return resolverBloques(cuadro, [
    {
      id: 'poblacion',
      encabezado: 'Grupos de población (en miles) y condición de actividad',
      filas: Object.entries(CAMPOS_POBLACION),
      ignorar: TASAS_RESUMEN,
    },
    {
      id: 'actividad',
      encabezado: 'Actividad',
      filas: grupos,
      ignorar: subtitulo,
    },
    { id: 'empleo', encabezado: 'Empleo', filas: grupos, ignorar: subtitulo },
    {
      id: 'desocupacion',
      encabezado: 'Desocupación',
      filas: grupos,
      ignorar: subtitulo,
    },
  ])
}

function leerDimensiones(cuadro, dimensiones, opciones = {}) {
  const {
    omitirDimensiones = [],
    omitirCategorias = [],
    ignorar = [],
  } = opciones
  const bloques = dimensiones
    .filter(item => !omitirDimensiones.includes(item.id))
    .map(item => ({
      id: item.id,
      encabezado: item.etiquetas,
      filas: item.categorias
        .filter(cat => !omitirCategorias.includes(`${item.id}/${cat.id}`))
        .map(cat => [cat.id, cat.etiquetas]),
      ignorar: opciones.ignorarEn?.[item.id] || [],
    }))
  return resolverBloques(cuadro, bloques, { ignorar })
}

function filasDimensiones(periodos, dimensiones, participacion, tasa) {
  const filas = []
  for (const base of periodos) {
    for (const dimension of dimensiones) {
      for (const categoria of dimension.categorias) {
        filas.push({
          ...base,
          dimension: dimension.id,
          categoria: categoria.id,
          participacion: participacion.valor(
            dimension.id,
            categoria.id,
            base.periodo,
          ),
          tasa: tasa.valor(dimension.id, categoria.id, base.periodo),
        })
      }
    }
  }
  return filas
}

const FILAS_CATEGORIA = CATEGORIAS_INFORMALIDAD.map(item => [
  item.campo,
  item.nombre,
])
const CAMPOS_CATEGORIA = Object.fromEntries(FILAS_CATEGORIA)

function leerInformalidad(cuadros) {
  const [c21, c22, c23, c24, c25] = cuadros
  const periodos = exigirMismosPeriodos(cuadros)

  const composicion = resolverBloques(
    c21,
    [
      { id: 'total', filas: [['tasaEmpleo', 'Tasa de empleo']] },
      {
        id: 'formal',
        encabezado: 'Formales',
        campoEncabezado: 'total',
        filas: FILAS_CATEGORIA,
      },
      {
        id: 'informal',
        encabezado: ['Informales', 'Infomales'],
        campoEncabezado: 'total',
        filas: [...FILAS_CATEGORIA, ['nsNr', 'Ns/Nr']],
      },
    ],
    {
      ignorar: [
        'Condición de formalidad en el empleo',
        'Condición de formalidad en el emplo',
      ],
    },
  )

  const empleo = resolverBloques(
    c22,
    [
      {
        id: 'formal',
        encabezado: 'Empleo formal',
        campoEncabezado: 'total',
        filas: [
          ['sectorFormal', 'En el sector formal'],
          ['sectorHogares', 'En el sector hogares'],
        ],
      },
      {
        id: 'informal',
        encabezado: 'Empleo informal',
        campoEncabezado: 'total',
        filas: [
          ['sectorFormal', 'En el sector formal'],
          ['sectorInformal', 'En el sector informal'],
          ['sectorHogares', 'En el sector hogares'],
          ['nsNrSector', 'Ns/nr sector'],
          ['nsNr', 'Ns/nr empleo'],
        ],
      },
    ],
    { ignorar: ['Población ocupada'] },
  )

  const sector = resolverBloques(
    c23,
    [
      {
        id: 'sectorFormal',
        encabezado: 'Sector formal',
        campoEncabezado: 'participacion',
        filas: [
          ['empleoFormal', 'Empleo formal'],
          ['empleoInformal', 'Empleo informal'],
        ],
      },
      {
        id: 'sectorInformal',
        encabezado: 'Sector informal',
        campoEncabezado: 'participacion',
        filas: [['empleoInformal', 'Empleo informal']],
      },
      {
        id: 'sectorHogares',
        encabezado: 'Sector hogares',
        campoEncabezado: 'participacion',
        filas: [
          ['empleoFormal', 'Empleo formal'],
          ['empleoInformal', 'Empleo informal'],
        ],
      },
    ],
    { ignorar: ['Población ocupada'] },
  )

  const tasas = resolverBloques(
    c24,
    bloquePlano({
      tasaInformalidad: 'Tasa de informalidad',
      ...CAMPOS_CATEGORIA,
    }),
    { ignorar: ['Categoría ocupacional'] },
  )
  const distribucion = resolverBloques(c25, bloquePlano(CAMPOS_CATEGORIA), {
    ignorar: ['Informalidad'],
  })

  const conTotal = ['total', ...Object.keys(CAMPOS_CATEGORIA)]
  const sectorCompleto = ['participacion', 'empleoFormal', 'empleoInformal']

  return periodos.map(base => {
    const p = base.periodo
    return {
      ...base,
      tasaInformalidad: tasas.valor('tabla', 'tasaInformalidad', p),
      tasasPorCategoria: campos(tasas, 'tabla', CAMPOS_CATEGORIA, p),
      distribucion: campos(distribucion, 'tabla', CAMPOS_CATEGORIA, p),
      composicionEmpleo: {
        tasaEmpleo: composicion.valor('total', 'tasaEmpleo', p),
        formal: campos(composicion, 'formal', conTotal, p),
        informal: campos(composicion, 'informal', conTotal, p),
        nsNr: composicion.valor('informal', 'nsNr', p),
      },
      empleoPorSector: {
        formal: campos(
          empleo,
          'formal',
          ['total', 'sectorFormal', 'sectorHogares'],
          p,
        ),
        informal: campos(
          empleo,
          'informal',
          [
            'total',
            'sectorFormal',
            'sectorInformal',
            'sectorHogares',
            'nsNrSector',
          ],
          p,
        ),
        nsNr: empleo.valor('informal', 'nsNr', p),
      },
      sectorPorEmpleo: {
        sectorFormal: campos(sector, 'sectorFormal', sectorCompleto, p),
        sectorInformal: campos(
          sector,
          'sectorInformal',
          ['participacion', 'empleoInformal'],
          p,
        ),
        sectorHogares: campos(sector, 'sectorHogares', sectorCompleto, p),
      },
    }
  })
}

function corregirErratas(texto) {
  return texto
    .replace(/\bemplo\b/g, 'empleo')
    .replace(/asalarida/g, 'asalariada')
}

function reunirNotas(cuadros) {
  const notas = new Map()
  for (const cuadro of cuadros) {
    for (const cruda of cuadro.notas) {
      const numero = cruda.match(/^\((\d+)\)/)?.[1]
      const limpio = corregirErratas(
        cruda.replace(/^\(\d+\)\s*/, '').replace(/^nota:\s*/i, ''),
      )
      const texto = limpio.charAt(0).toUpperCase() + limpio.slice(1)
      const clave = claveCelda(texto)
      if (!notas.has(clave)) {
        notas.set(clave, { texto, cuadros: [], referencias: [] })
      }
      const nota = notas.get(clave)
      if (!nota.cuadros.includes(cuadro.numero)) {
        nota.cuadros.push(cuadro.numero)
      }
      if (!numero) continue
      for (const fila of cuadro.cuerpo) {
        if (!fila.texto.includes(`(${numero})`)) continue
        const referencia = corregirErratas(limpiarNombreCuadro(fila.texto))
        if (!nota.referencias.includes(referencia)) {
          nota.referencias.push(referencia)
        }
      }
    }
  }
  return [...notas.values()]
}

export function parsearLibroPerfil(buffer) {
  const libro = leerLibroEph(buffer)
  const numeros = [
    '1.1',
    '1.2',
    '1.3',
    '1.4',
    '1.5',
    '1.6',
    '1.7',
    '2.1',
    '2.2',
    '2.3',
    '2.4',
    '2.5',
  ]
  const cuadros = numeros.map(numero => abrirCuadro(libro, numero))
  const [c11, c12, c13, c14, c15, c16, c17, ...formales] = cuadros
  const periodos = exigirMismosPeriodos(cuadros.slice(0, 7))

  const tasas = resolverBloques(c11, bloquePlano(CAMPOS_TASAS))
  const presion = resolverBloques(
    c12,
    bloquePlano(CAMPOS_PRESION, ['Población Económicamente Activa']),
  )
  const resumen = leerResumen(c13)

  const poblacion = periodos.map(base => ({
    ...base,
    ...campos(resumen, 'poblacion', CAMPOS_POBLACION, base.periodo),
    tasas: campos(tasas, 'tabla', CAMPOS_TASAS, base.periodo),
    presion: campos(presion, 'tabla', CAMPOS_PRESION, base.periodo),
  }))

  const grupos = periodos.flatMap(base =>
    GRUPOS_PERFIL.map(grupo => ({
      ...base,
      grupo: grupo.id,
      actividad: resumen.valor('actividad', grupo.id, base.periodo),
      empleo: resumen.valor('empleo', grupo.id, base.periodo),
      desocupacion: resumen.valor('desocupacion', grupo.id, base.periodo),
    })),
  )

  const ocupados = filasDimensiones(
    periodos,
    DIMENSIONES_OCUPADOS,
    leerDimensiones(c15, DIMENSIONES_OCUPADOS, {
      ignorar: ['Población ocupada'],
    }),
    leerDimensiones(c14, DIMENSIONES_OCUPADOS, {
      ignorar: ['Tasa de empleo'],
      omitirDimensiones: ['descuento-jubilatorio', 'aportes-propios'],
      // "No asalariado" is a subtotal of the three non-employee categories.
      ignorarEn: { 'categoria-ocupacional': ['No asalariado'] },
    }),
  )

  const sinAnterior = [
    'categoria-ocupacional',
    'tipo-establecimiento',
    'calificacion',
    'rama',
  ].map(id => `${id}/sin-ocupacion-anterior`)
  const desocupados = filasDimensiones(
    periodos,
    DIMENSIONES_DESOCUPADOS,
    leerDimensiones(c17, DIMENSIONES_DESOCUPADOS, {
      ignorar: [
        'Población desocupada',
        'Población desocupada con ocupación anterior',
      ],
      omitirCategorias: sinAnterior,
    }),
    leerDimensiones(c16, DIMENSIONES_DESOCUPADOS, {
      ignorar: ['Tasa de desocupación'],
    }),
  )

  const informalidad = leerInformalidad(formales)
  const provisorios = c11.columnas
    .filter(columna => columna.encabezadoTrimestre.includes('*'))
    .map(columna => columna.periodo)

  return {
    poblacion,
    grupos,
    ocupados,
    desocupados,
    informalidad,
    notas: reunirNotas(cuadros),
    provisorios,
  }
}
