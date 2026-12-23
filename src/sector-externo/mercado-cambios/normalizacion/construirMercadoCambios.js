import {
  API_MERCADO,
  API_SECTORES,
  CAMPOS_ANCHO,
  CAMPOS_POR_CODIGO,
  CODIGO_MEMORANDUM,
  CODIGO_RESULTADO,
  CODIGOS_EGRESO,
  CODIGOS_INGRESO,
  CODIGOS_NETO,
  FRECUENCIA,
  FUENTE,
  FUENTE_URL,
  OPENAPI_URL,
  SECTORES,
  SECTORES_FUENTE,
  UNIDAD,
} from '@/sector-externo/mercado-cambios/catalogo.js'
import {
  descripcionRubro,
  fechaDesdePeriodo,
  partesPeriodo,
} from '@/sector-externo/mercado-cambios/extraccion/extraerMercadoCambios.js'

const INGRESO_SET = new Set(CODIGOS_INGRESO)
const EGRESO_SET = new Set(CODIGOS_EGRESO)
const NETO_SET = new Set(CODIGOS_NETO)

/**
 * Flatten a /mercado tree.
 * @param {object} payload
 * @returns {Array<{
 *   codigo: number,
 *   concepto: string,
 *   codigoPadre: number|null,
 *   nivel: number,
 *   monto: number,
 *   hoja: boolean,
 * }>}
 */
export function aplanarRubros(payload) {
  const filas = []

  function walk(nodo, codigoPadre, nivel) {
    const codigo = Number(nodo.codigo)
    const concepto = descripcionRubro(nodo) || String(codigo)
    const monto = Number(nodo.monto)
    const hijos = Array.isArray(nodo.hijos) ? nodo.hijos : []

    filas.push({
      codigo,
      concepto,
      codigoPadre,
      nivel,
      monto,
      hoja: hijos.length === 0,
    })

    for (const hijo of hijos) {
      walk(hijo, codigo, nivel + 1)
    }
  }

  for (const rubro of payload.rubros || []) {
    walk(rubro, null, 0)
  }

  return filas
}

/**
 * Flow direction for a market concept.
 * @param {{ codigo: number, codigoPadre: number|null }} fila
 * @param {Map<number, { codigo: number, codigoPadre: number|null }>} porCodigo
 * @returns {'ingreso'|'egreso'|'neto'|'resultado'|'memorandum'}
 */
export function signoDeConcepto(fila, porCodigo) {
  if (fila.codigo === CODIGO_RESULTADO) return 'resultado'
  if (fila.codigo === CODIGO_MEMORANDUM) return 'memorandum'

  let actual = fila
  while (actual) {
    if (INGRESO_SET.has(actual.codigo)) return 'ingreso'
    if (EGRESO_SET.has(actual.codigo)) return 'egreso'
    if (NETO_SET.has(actual.codigo)) return 'neto'
    if (actual.codigoPadre == null) break
    actual = porCodigo.get(actual.codigoPadre)
  }

  return 'neto'
}

/**
 * Gross inflows/outflows of the foreign-exchange market.
 *
 * ingresos = sum of leaf amounts > 0 under resultado 5000
 * egresos  = sum of abs(leaf amounts < 0) under resultado 5000
 * The memorandum 6000 is excluded.
 * Equivalent check: ingresos nodes + positive net leaves;
 * abs(egreso nodes) + abs(negative net leaves).
 *
 * @param {object} payload
 * @returns {{ ingresos: number, egresos: number, neto: number, resultado: number }}
 */
export function totalesDesdePayload(payload) {
  const filas = aplanarRubros(payload)
  const porCodigo = new Map(filas.map(f => [f.codigo, f]))
  const resultado = porCodigo.get(CODIGO_RESULTADO)?.monto ?? 0

  const bajoResultado = new Set()
  function marcar(codigo) {
    bajoResultado.add(codigo)
    for (const fila of filas) {
      if (fila.codigoPadre === codigo) marcar(fila.codigo)
    }
  }
  if (porCodigo.has(CODIGO_RESULTADO)) marcar(CODIGO_RESULTADO)

  let ingresos = 0
  let egresos = 0
  for (const fila of filas) {
    if (!fila.hoja) continue
    if (!bajoResultado.has(fila.codigo)) continue
    if (fila.codigo === CODIGO_RESULTADO) continue
    if (fila.monto > 0) ingresos += fila.monto
    else if (fila.monto < 0) egresos += Math.abs(fila.monto)
  }

  return {
    ingresos: redondear(ingresos),
    egresos: redondear(egresos),
    neto: redondear(ingresos - egresos),
    resultado: redondear(resultado),
  }
}

/**
 * @param {number} valor
 * @param {number} [decimales]
 */
export function redondear(valor, decimales = 6) {
  const factor = 10 ** decimales
  return Math.round((Number(valor) + Number.EPSILON) * factor) / factor
}

/**
 * Convert plain USD to millions.
 * @param {number} montoUsd
 */
export function millonesDesdeUsd(montoUsd) {
  return redondear(Number(montoUsd) / 1_000_000, 6)
}

/**
 * @param {object} payload
 * @returns {Record<string, number|null>}
 */
export function filaAnchaDesdePayload(payload) {
  const porCodigo = new Map()
  for (const fila of aplanarRubros(payload)) {
    porCodigo.set(fila.codigo, fila.monto)
  }

  const out = {}
  for (const [codigo, campo] of Object.entries(CAMPOS_POR_CODIGO)) {
    const valor = porCodigo.get(Number(codigo))
    out[campo] = valor === undefined ? null : valor
  }
  return out
}

/**
 * @param {Iterable<object>} payloads
 */
export function diccionarioConceptos(payloads) {
  const porCodigo = new Map()

  for (const payload of payloads) {
    const filas = aplanarRubros(payload)
    const indice = new Map(filas.map(f => [f.codigo, f]))
    for (const fila of filas) {
      if (!porCodigo.has(fila.codigo)) {
        porCodigo.set(fila.codigo, {
          codigo: fila.codigo,
          concepto: fila.concepto,
          codigoPadre: fila.codigoPadre,
          nivel: fila.nivel,
          hoja: fila.hoja,
          signo: signoDeConcepto(fila, indice),
        })
      }
    }
  }

  return [...porCodigo.values()].sort((a, b) => {
    if (a.nivel !== b.nivel) return a.nivel - b.nivel
    return a.codigo - b.codigo
  })
}

function diccionarioDesdeConceptos(filasConceptosDeUnMes) {
  const porCodigo = new Map()
  for (const fila of filasConceptosDeUnMes || []) {
    if (!porCodigo.has(fila.codigo)) {
      porCodigo.set(fila.codigo, {
        codigo: fila.codigo,
        concepto: fila.concepto,
        codigoPadre: fila.codigoPadre ?? null,
        nivel: fila.nivel,
        hoja: Boolean(fila.hoja),
        signo: fila.signo || 'neto',
      })
    }
  }
  return [...porCodigo.values()].sort((a, b) => {
    if (a.nivel !== b.nivel) return a.nivel - b.nivel
    return a.codigo - b.codigo
  })
}

export function catalogoSectores() {
  return Object.entries(SECTORES)
    .map(([codigo, nombre]) => ({
      sector: Number(codigo),
      nombre,
    }))
    .sort((a, b) => a.sector - b.sector)
}

/**
 * Flatten one sector tree and convert USD to millions.
 * @param {object[]} raices
 */
export function aplanarSector(raices) {
  const filas = []

  function walk(nodo, codigoPadre, nivel) {
    const hijos = Array.isArray(nodo.hijos) ? nodo.hijos : []
    filas.push({
      sector: Number(nodo.sector),
      codigo: Number(nodo.codigo),
      concepto: descripcionRubro(nodo) || String(nodo.codigo),
      codigoPadre,
      nivel,
      montoUsd: Number(nodo.monto),
      hoja: hijos.length === 0,
    })
    for (const hijo of hijos) {
      walk(hijo, Number(nodo.codigo), nivel + 1)
    }
  }

  for (const raiz of raices || []) {
    walk(raiz, null, 0)
  }

  return filas
}

/**
 * Compact monthly row for one sector.
 * ingresos/egresos use the same leaf-sign rule as the market tree,
 * after converting USD to millions.
 *
 * @param {object[]} raices
 */
export function filaSectorDesdeRaices(raices) {
  const filas = aplanarSector(raices)
  const porCodigo = new Map()
  for (const fila of filas) {
    porCodigo.set(fila.codigo, fila)
  }

  const noInformado = millonesDesdeUsd(porCodigo.get(70)?.montoUsd ?? 0)
  const cuentaCorriente = millonesDesdeUsd(porCodigo.get(1000)?.montoUsd ?? 0)
  const cuentaCapital = millonesDesdeUsd(porCodigo.get(2000)?.montoUsd ?? 0)
  const cuentaFinanciera = millonesDesdeUsd(porCodigo.get(3000)?.montoUsd ?? 0)

  let ingresosUsd = 0
  let egresosUsd = 0
  for (const fila of filas) {
    if (!fila.hoja) continue
    if (fila.montoUsd > 0) ingresosUsd += fila.montoUsd
    else if (fila.montoUsd < 0) egresosUsd += Math.abs(fila.montoUsd)
  }

  const sector = Number(raices[0]?.sector)
  return {
    sector,
    sectorNombre: SECTORES[sector] || `Sector ${sector}`,
    noInformado,
    cuentaCorriente,
    cuentaCapital,
    cuentaFinanciera,
    neto: redondear(
      noInformado + cuentaCorriente + cuentaCapital + cuentaFinanciera,
    ),
    ingresos: millonesDesdeUsd(ingresosUsd),
    egresos: millonesDesdeUsd(egresosUsd),
  }
}

/**
 * @param {object[]} payload
 */
export function filasSectoresDesdePayload(payload) {
  const grupo = payload[0]
  const porSector = new Map()

  for (const nodo of grupo?.Sectores || []) {
    const sector = Number(nodo.sector)
    if (!porSector.has(sector)) porSector.set(sector, [])
    porSector.get(sector).push(nodo)
  }

  return [...porSector.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([, raices]) => filaSectorDesdeRaices(raices))
}

/**
 * Merge existing market series with newly downloaded months.
 */
export function construirMercadoCambios({
  existentes = {},
  descargadosMercado,
  descargadosSectores,
  ahora = new Date(),
}) {
  const seriePorFecha = new Map()
  const conceptosPorFecha = new Map()
  const sectoresPorFecha = new Map()

  for (const fila of existentes.serie || []) {
    if (!fila?.fecha) continue
    seriePorFecha.set(String(fila.fecha), { ...fila })
  }

  for (const fila of existentes.conceptos || []) {
    if (!fila?.fecha) continue
    const fecha = String(fila.fecha)
    if (!conceptosPorFecha.has(fecha)) conceptosPorFecha.set(fecha, [])
    conceptosPorFecha.get(fecha).push({ ...fila })
  }

  for (const fila of existentes.sectores || []) {
    if (!fila?.fecha) continue
    const fecha = String(fila.fecha)
    if (!sectoresPorFecha.has(fecha)) sectoresPorFecha.set(fecha, [])
    sectoresPorFecha.get(fecha).push({ ...fila })
  }

  for (const [periodo, payload] of descargadosMercado || []) {
    const fecha = fechaDesdePeriodo(periodo)
    const { anio, mes } = partesPeriodo(periodo)
    const anchos = filaAnchaDesdePayload(payload)
    const totales = totalesDesdePayload(payload)
    const filas = aplanarRubros(payload)
    const indice = new Map(filas.map(f => [f.codigo, f]))

    seriePorFecha.set(fecha, {
      fecha,
      anio,
      mes,
      ingresos: totales.ingresos,
      egresos: totales.egresos,
      neto: totales.neto,
      ...Object.fromEntries(CAMPOS_ANCHO.map(c => [c, anchos[c] ?? null])),
    })

    conceptosPorFecha.set(
      fecha,
      filas.map(fila => ({
        fecha,
        codigo: fila.codigo,
        concepto: fila.concepto,
        codigoPadre: fila.codigoPadre,
        nivel: fila.nivel,
        monto: fila.monto,
        hoja: fila.hoja,
        signo: signoDeConcepto(fila, indice),
      })),
    )
  }

  for (const [periodo, payload] of descargadosSectores || []) {
    const fecha = fechaDesdePeriodo(periodo)
    const { anio, mes } = partesPeriodo(periodo)
    sectoresPorFecha.set(
      fecha,
      filasSectoresDesdePayload(payload).map(fila => ({
        fecha,
        anio,
        mes,
        ...fila,
      })),
    )
  }

  const serie = [...seriePorFecha.values()].sort((a, b) =>
    String(a.fecha).localeCompare(String(b.fecha)),
  )

  const conceptos = [...conceptosPorFecha.keys()]
    .sort()
    .flatMap(fecha => conceptosPorFecha.get(fecha) || [])
    .sort((a, b) => {
      const porFecha = String(a.fecha).localeCompare(String(b.fecha))
      if (porFecha) return porFecha
      if (a.nivel !== b.nivel) return a.nivel - b.nivel
      return a.codigo - b.codigo
    })

  const sectores = [...sectoresPorFecha.keys()]
    .sort()
    .flatMap(fecha => sectoresPorFecha.get(fecha) || [])
    .sort((a, b) => {
      const porFecha = String(a.fecha).localeCompare(String(b.fecha))
      if (porFecha) return porFecha
      return a.sector - b.sector
    })

  let conceptosMeta
  if (descargadosMercado?.size) {
    const ultimoPeriodo = [...descargadosMercado.keys()].sort().at(-1)
    conceptosMeta = diccionarioConceptos([
      descargadosMercado.get(ultimoPeriodo),
    ])
  } else {
    const ultimaFecha = serie.at(-1)?.fecha
    conceptosMeta = diccionarioDesdeConceptos(
      conceptosPorFecha.get(ultimaFecha) || [],
    )
  }

  const meta = {
    fuente: FUENTE,
    fuenteUrl: FUENTE_URL,
    apiUrl: API_MERCADO,
    apiSectoresUrl: API_SECTORES,
    openapiUrl: OPENAPI_URL,
    unidad: UNIDAD,
    frecuencia: FRECUENCIA,
    desde: serie[0]?.fecha || null,
    hasta: serie.at(-1)?.fecha || null,
    sectoresDesde: sectores[0]?.fecha || null,
    sectoresHasta: sectores.at(-1)?.fecha || null,
    ultimaActualizacion: ahora.toISOString(),
    totales: {
      ingresos:
        'Suma de las hojas con monto > 0 bajo el resultado 5000. Equivale a la suma de los nodos de ingreso BCRA (1002, 1005, 1008, 1011, 2001, 3002, 3005, 3008) más las hojas netas positivas (3010-3013, 4000).',
      egresos:
        'Suma del valor absoluto de las hojas con monto < 0 bajo el resultado 5000. Equivale al valor absoluto de los nodos de egreso BCRA (1003, 1006, 1009, 1012, 2002, 3003, 3006, 3009) más el valor absoluto de las hojas netas negativas.',
      neto: 'ingresos − egresos. Coincide con el resultado 5000, salvo redondeo.',
      exclusion:
        'El ítem de memorándum 6000 no entra en ingresos ni en egresos.',
      signos:
        'En /mercado y /sectores los ingresos de fondos van con signo positivo y las salidas con signo negativo.',
    },
    conceptos: conceptosMeta,
    sectores: catalogoSectores(),
    sectoresFuente: SECTORES_FUENTE,
  }

  return { serie, conceptos, sectores, meta }
}
