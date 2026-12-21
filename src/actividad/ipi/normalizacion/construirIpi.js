import {
  ANIO_BASE_IPI_MANUFACTURERO,
  ANIO_BASE_IPI_MINERO,
  CODIGO_GENERAL_MANUFACTURERO,
  CODIGO_GENERAL_MINERO,
  DIVISIONES_MANUFACTURERO,
  FUENTE_IPI,
  GRUPOS_MINERO,
  METODOLOGIA_IPI,
  SERIE_DESESTACIONALIZADA,
  SERIE_ORIGINAL,
  SERIE_TENDENCIA,
  TIPO_INDICE,
  TIPO_MOM,
  TIPO_YOY,
  idDivisionManufacturero,
  idItemMinero,
  nivelDivisionManufacturero,
  nombreCorto,
  parentDivisionManufacturero,
  serieNormalizada,
} from '@/actividad/ipi/catalogo.js'
import {
  fechaActualizado,
  periodoMensual,
  valorPublicado,
} from '@/actividad/emae/normalizacion/periodos.js'

const DIVISION_POR_ID = new Map(
  DIVISIONES_MANUFACTURERO.map(item => [item.id, item]),
)

const CAMPOS_GENERAL = [
  { campo: 'original', serie: SERIE_ORIGINAL, tipo: TIPO_INDICE },
  {
    campo: 'desestacionalizada',
    serie: SERIE_DESESTACIONALIZADA,
    tipo: TIPO_INDICE,
  },
  { campo: 'tendenciaCiclo', serie: SERIE_TENDENCIA, tipo: TIPO_INDICE },
  { campo: 'variacionInteranual', serie: SERIE_ORIGINAL, tipo: TIPO_YOY },
  {
    campo: 'variacionMensual',
    serie: SERIE_DESESTACIONALIZADA,
    tipo: TIPO_MOM,
  },
]

function campoGeneral(fila) {
  const serie = serieNormalizada(fila.serie)
  const tipo = fila.tipo_de_indicador
  return CAMPOS_GENERAL.find(item => item.serie === serie && item.tipo === tipo)
    ?.campo
}

function seriesPresentes(filas) {
  const presentes = new Set()
  for (const fila of filas || []) {
    const campo = campoGeneral(fila)
    if (campo) presentes.add(campo)
  }
  return CAMPOS_GENERAL.map(item => item.campo).filter(campo =>
    presentes.has(campo),
  )
}

function construirGeneral(filas) {
  const campos = seriesPresentes(filas)
  const seriesMap = new Map()

  for (const fila of filas || []) {
    const campo = campoGeneral(fila)
    if (!campo) continue
    const fecha = periodoMensual(fila)
    if (!seriesMap.has(fecha)) {
      const item = { fecha }
      for (const serie of campos) item[serie] = null
      seriesMap.set(fecha, item)
    }
    seriesMap.get(fecha)[campo] = valorPublicado(fila.valor)
  }

  return {
    campos,
    series: [...seriesMap.values()].sort((a, b) =>
      a.fecha.localeCompare(b.fecha),
    ),
  }
}

function itemApertura({
  fecha,
  divisionId,
  division,
  nivel,
  parentId,
  hayIndice,
  hayYoY,
  indice,
  variacionInteranual,
}) {
  const fila = { fecha, divisionId, division, nivel }
  if (parentId) fila.parentId = parentId
  if (hayIndice) fila.indice = indice
  if (hayYoY) fila.variacionInteranual = variacionInteranual
  return fila
}

function ordenApertura(a, b) {
  const fecha = a.fecha.localeCompare(b.fecha)
  if (fecha !== 0) return fecha
  return a.divisionId.localeCompare(b.divisionId, 'es')
}

function construirAperturas(filas, resolver) {
  const mapa = new Map()
  const items = new Map()
  let hayIndice = false
  let hayYoY = false

  for (const fila of filas || []) {
    if (
      fila.tipo_de_indicador !== TIPO_INDICE &&
      fila.tipo_de_indicador !== TIPO_YOY
    ) {
      continue
    }
    if (serieNormalizada(fila.serie) !== SERIE_ORIGINAL) continue
    const meta = resolver(fila)
    if (!meta || meta.nivel === 'general') continue
    const fecha = periodoMensual(fila)
    items.set(meta.divisionId, meta)
    const clave = `${fecha}|${meta.divisionId}`
    if (!mapa.has(clave)) {
      mapa.set(clave, {
        fecha,
        divisionId: meta.divisionId,
        division: meta.division,
        nivel: meta.nivel,
        parentId: meta.parentId,
        indice: null,
        variacionInteranual: null,
      })
    }
    const item = mapa.get(clave)
    if (fila.descripcion) item.division = String(fila.descripcion).trim()
    if (fila.tipo_de_indicador === TIPO_INDICE) {
      hayIndice = true
      item.indice = valorPublicado(fila.valor)
    } else {
      hayYoY = true
      item.variacionInteranual = valorPublicado(fila.valor)
    }
  }

  const aperturas = [...mapa.values()]
    .map(item =>
      itemApertura({
        ...item,
        hayIndice,
        hayYoY,
      }),
    )
    .sort(ordenApertura)

  return { aperturas, items: [...items.values()], hayIndice, hayYoY }
}

function resolverManufacturero(fila) {
  const divisionId = idDivisionManufacturero(fila.codigo_CLaNAE_2004)
  if (!divisionId) return null
  const catalogo = DIVISION_POR_ID.get(divisionId)
  return {
    divisionId,
    division:
      catalogo?.nombre ||
      String(fila.descripcion || divisionId)
        .replace(/\s+/g, ' ')
        .trim(),
    nivel: nivelDivisionManufacturero(divisionId),
    parentId: parentDivisionManufacturero(divisionId),
  }
}

function catalogoMineroDesdeFilas(filas) {
  const porId = new Map()
  for (const fila of filas || []) {
    const divisionId = idItemMinero(fila)
    if (!divisionId || porId.has(divisionId)) continue
    porId.set(divisionId, {
      divisionId,
      clanae: String(fila.codigo_ClaNAE_2010 || '').trim(),
      division: String(fila.descripcion || divisionId)
        .replace(/\s+/g, ' ')
        .trim(),
    })
  }

  const porClanae = new Map()
  for (const item of porId.values()) {
    const lista = porClanae.get(item.clanae) || []
    lista.push(item)
    porClanae.set(item.clanae, lista)
  }

  const grupoNoMetaliferos = [...porId.values()].find(
    item => item.clanae === '05.100 y 08',
  )
  const grupoPetroleo = [...porId.values()].find(
    item => item.clanae === '06 y 09.1',
  )
  const grupoMetaliferos = [...porId.values()].find(
    item => item.clanae === '07.10 y 07.29',
  )

  return [...porId.values()].map(item => {
    if (item.clanae === CODIGO_GENERAL_MINERO) {
      return {
        divisionId: item.divisionId,
        division: item.division,
        nivel: 'general',
        parentId: null,
      }
    }
    if (GRUPOS_MINERO.includes(item.clanae)) {
      return {
        divisionId: item.divisionId,
        division: item.division,
        nivel: 'division',
        parentId: CODIGO_GENERAL_MINERO,
      }
    }
    if (['06.100', '06.200', '09.100'].includes(item.clanae)) {
      return {
        divisionId: item.divisionId,
        division: item.division,
        nivel: 'rama',
        parentId: grupoPetroleo?.divisionId || CODIGO_GENERAL_MINERO,
      }
    }
    if (item.clanae.startsWith('07.')) {
      return {
        divisionId: item.divisionId,
        division: item.division,
        nivel: 'rama',
        parentId: grupoMetaliferos?.divisionId || CODIGO_GENERAL_MINERO,
      }
    }

    const hermanos = porClanae.get(item.clanae) || []
    const grupoHermano = hermanos.find(
      hermano =>
        hermano.divisionId !== item.divisionId &&
        hermano.division.startsWith('Extracción'),
    )
    if (grupoHermano) {
      return {
        divisionId: item.divisionId,
        division: item.division,
        nivel: 'rama',
        parentId: grupoHermano.divisionId,
      }
    }
    if (item.division.startsWith('Extracción')) {
      return {
        divisionId: item.divisionId,
        division: item.division,
        nivel: 'subdivision',
        parentId: grupoNoMetaliferos?.divisionId || CODIGO_GENERAL_MINERO,
      }
    }
    return {
      divisionId: item.divisionId,
      division: item.division,
      nivel: 'rama',
      parentId: grupoNoMetaliferos?.divisionId || CODIGO_GENERAL_MINERO,
    }
  })
}

function catalogoPublico(items) {
  return items
    .map(item => ({
      id: item.divisionId || item.id,
      nombre: item.division || item.nombre,
      nombreCorto: nombreCorto(item.divisionId || item.id, item.division),
      nivel: item.nivel,
      parentId: item.parentId ?? null,
    }))
    .sort((a, b) => a.id.localeCompare(b.id, 'es'))
}

function catalogoManufacturero(ids, nombres) {
  const items = [
    {
      id: CODIGO_GENERAL_MANUFACTURERO,
      nombre: 'IPI Manufacturero - Nivel general',
      nivel: 'general',
      parentId: null,
    },
  ]
  const vistos = new Set([CODIGO_GENERAL_MANUFACTURERO])

  for (const division of DIVISIONES_MANUFACTURERO) {
    if (!ids.has(division.id)) continue
    items.push({
      id: division.id,
      nombre: nombres.get(division.id) || division.nombre,
      nivel: 'division',
      parentId: CODIGO_GENERAL_MANUFACTURERO,
    })
    vistos.add(division.id)
  }

  const extra = [...ids]
    .filter(id => !vistos.has(id))
    .sort((a, b) => a.localeCompare(b, 'es'))
  for (const id of extra) {
    items.push({
      id,
      nombre: nombres.get(id) || id,
      nivel: nivelDivisionManufacturero(id),
      parentId: parentDivisionManufacturero(id),
    })
  }

  return catalogoPublico(
    items.map(item => ({
      divisionId: item.id,
      division: item.nombre,
      nivel: item.nivel,
      parentId: item.parentId,
    })),
  )
}

export function construirIpi(
  filasManufacturero,
  filasMinero,
  { actualizado } = {},
) {
  const generalManFilas = (filasManufacturero || []).filter(
    fila =>
      idDivisionManufacturero(fila.codigo_CLaNAE_2004) ===
      CODIGO_GENERAL_MANUFACTURERO,
  )
  const generalMinFilas = (filasMinero || []).filter(
    fila =>
      String(fila.codigo_ClaNAE_2010 || '').trim() === CODIGO_GENERAL_MINERO,
  )

  const generalMan = construirGeneral(generalManFilas)
  const generalMin = construirGeneral(generalMinFilas)

  const aperturasMan = construirAperturas(
    filasManufacturero,
    resolverManufacturero,
  )

  const catalogoMineroItems = catalogoMineroDesdeFilas(filasMinero)
  const mineroPorId = new Map(
    catalogoMineroItems.map(item => [item.divisionId, item]),
  )
  const aperturasMin = construirAperturas(filasMinero, fila =>
    mineroPorId.get(idItemMinero(fila)),
  )

  const idsMan = new Set(
    (filasManufacturero || [])
      .map(fila => idDivisionManufacturero(fila.codigo_CLaNAE_2004))
      .filter(Boolean),
  )
  const nombresMan = new Map()
  for (const fila of filasManufacturero || []) {
    const id = idDivisionManufacturero(fila.codigo_CLaNAE_2004)
    if (id && fila.descripcion) {
      nombresMan.set(id, String(fila.descripcion).replace(/\s+/g, ' ').trim())
    }
  }

  const ultimoMesManufacturero = generalMan.series.at(-1)?.fecha || null
  const ultimoMesMinero = generalMin.series.at(-1)?.fecha || null

  const notas = [METODOLOGIA_IPI]
  const faltantesMan = CAMPOS_GENERAL.map(item => item.campo).filter(
    campo => !generalMan.campos.includes(campo),
  )
  const faltantesMin = CAMPOS_GENERAL.map(item => item.campo).filter(
    campo => !generalMin.campos.includes(campo),
  )
  if (faltantesMan.length) {
    notas.push(
      `INDEC no publicó estas series del IPI manufacturero y se omiten: ${faltantesMan.join(', ')}.`,
    )
  }
  if (faltantesMin.length) {
    notas.push(
      `INDEC no publicó estas series del IPI minero y se omiten: ${faltantesMin.join(', ')}.`,
    )
  }

  return {
    manufacturero: generalMan.series,
    manufactureroDivisiones: aperturasMan.aperturas,
    minero: generalMin.series,
    mineroDesglose: aperturasMin.aperturas,
    meta: {
      fuente: FUENTE_IPI,
      actualizado: actualizado || fechaActualizado(),
      anioBase: {
        manufacturero: ANIO_BASE_IPI_MANUFACTURERO,
        minero: ANIO_BASE_IPI_MINERO,
      },
      ultimoMes: {
        manufacturero: ultimoMesManufacturero,
        minero: ultimoMesMinero,
      },
      metodologia: notas.join(' '),
      manufacturero: catalogoManufacturero(idsMan, nombresMan),
      minero: catalogoPublico(catalogoMineroItems),
    },
  }
}
