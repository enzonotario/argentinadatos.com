import {
  API_BASE,
  CAMPOS_ANCHO,
  CAMPOS_POR_CODIGO,
  FRECUENCIA,
  FUENTE,
  FUENTE_URL,
  OPENAPI_URL,
  UNIDAD,
} from '@/sector-externo/balance-cambiario/catalogo.js'
import {
  descripcionRubro,
  fechaDesdePeriodo,
  partesPeriodo,
} from '@/sector-externo/balance-cambiario/extraccion/extraerBalanceCambiario.js'

/**
 * Aplana el árbol de rubros de un mes.
 * @param {object} payload
 * @returns {Array<{
 *   codigo: number,
 *   concepto: string,
 *   codigoPadre: number|null,
 *   nivel: number,
 *   valor: number,
 * }>}
 */
export function aplanarRubros(payload) {
  const filas = []

  function walk(nodo, codigoPadre, nivel) {
    const codigo = Number(nodo.codigo)
    const concepto = descripcionRubro(nodo) || String(codigo)
    const valor = Number(nodo.monto)

    filas.push({
      codigo,
      concepto,
      codigoPadre,
      nivel,
      valor,
    })

    const hijos = Array.isArray(nodo.hijos) ? nodo.hijos : []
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
 * @param {object} payload
 * @returns {Record<string, number|null>}
 */
export function filaAnchaDesdePayload(payload) {
  return filaAnchaDesdeConceptos(aplanarRubros(payload))
}

/**
 * Rebuild the wide monthly row from the already flattened tree.
 * Used to add gross fields to historical months without refetching.
 *
 * @param {Array<{ codigo: number, valor: number }>} conceptosDeUnMes
 * @returns {Record<string, number|null>}
 */
export function filaAnchaDesdeConceptos(conceptosDeUnMes) {
  const porCodigo = new Map()
  for (const fila of conceptosDeUnMes || []) {
    porCodigo.set(Number(fila.codigo), Number(fila.valor))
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
 * @returns {Array<{ codigo: number, concepto: string, codigoPadre: number|null, nivel: number }>}
 */
export function diccionarioConceptos(payloads) {
  const porCodigo = new Map()

  for (const payload of payloads) {
    for (const fila of aplanarRubros(payload)) {
      if (!porCodigo.has(fila.codigo)) {
        porCodigo.set(fila.codigo, {
          codigo: fila.codigo,
          concepto: fila.concepto,
          codigoPadre: fila.codigoPadre,
          nivel: fila.nivel,
        })
      }
    }
  }

  return [...porCodigo.values()].sort((a, b) => {
    if (a.nivel !== b.nivel) return a.nivel - b.nivel
    return a.codigo - b.codigo
  })
}

/**
 * @param {Array<Record<string, unknown>>} filasConceptosDeUnMes
 */
function diccionarioDesdeConceptos(filasConceptosDeUnMes) {
  const porCodigo = new Map()
  for (const fila of filasConceptosDeUnMes || []) {
    if (!porCodigo.has(fila.codigo)) {
      porCodigo.set(fila.codigo, {
        codigo: fila.codigo,
        concepto: fila.concepto,
        codigoPadre: fila.codigoPadre ?? null,
        nivel: fila.nivel,
      })
    }
  }
  return [...porCodigo.values()].sort((a, b) => {
    if (a.nivel !== b.nivel) return a.nivel - b.nivel
    return a.codigo - b.codigo
  })
}

/**
 * Une series existentes con meses recién descargados.
 *
 * @param {{
 *   existentes?: {
 *     serie?: Array<Record<string, unknown>>,
 *     conceptos?: Array<Record<string, unknown>>,
 *   },
 *   descargados: Map<string, object>,
 *   ahora?: Date,
 * }} opciones
 */
export function construirBalanceCambiario({
  existentes = {},
  descargados,
  ahora = new Date(),
}) {
  const seriePorFecha = new Map()
  const conceptosPorFecha = new Map()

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

  for (const [periodo, payload] of descargados) {
    const fecha = fechaDesdePeriodo(periodo)
    const anchos = filaAnchaDesdePayload(payload)
    const { anio, mes } = partesPeriodo(periodo)

    seriePorFecha.set(fecha, {
      fecha,
      anio,
      mes,
      ...Object.fromEntries(CAMPOS_ANCHO.map(c => [c, anchos[c] ?? null])),
    })

    conceptosPorFecha.set(
      fecha,
      aplanarRubros(payload).map(fila => ({
        fecha,
        codigo: fila.codigo,
        concepto: fila.concepto,
        codigoPadre: fila.codigoPadre,
        nivel: fila.nivel,
        valor: fila.valor,
      })),
    )
  }

  for (const [fecha, fila] of seriePorFecha) {
    const conceptosDelMes = conceptosPorFecha.get(fecha) || []
    if (!conceptosDelMes.length) continue
    const anchos = filaAnchaDesdeConceptos(conceptosDelMes)
    seriePorFecha.set(fecha, {
      ...fila,
      ...Object.fromEntries(
        CAMPOS_ANCHO.map(c => [c, anchos[c] ?? fila[c] ?? null]),
      ),
    })
  }

  const serie = [...seriePorFecha.values()].sort((a, b) =>
    String(a.fecha).localeCompare(String(b.fecha)),
  )

  const conceptos = [...serie]
    .flatMap(fila => conceptosPorFecha.get(fila.fecha) || [])
    .sort((a, b) => {
      const porFecha = String(a.fecha).localeCompare(String(b.fecha))
      if (porFecha) return porFecha
      if (a.nivel !== b.nivel) return a.nivel - b.nivel
      return a.codigo - b.codigo
    })

  let conceptosMeta
  if (descargados.size) {
    const ultimoPeriodo = [...descargados.keys()].sort().at(-1)
    conceptosMeta = diccionarioConceptos([descargados.get(ultimoPeriodo)])
  } else {
    const ultimaFecha = serie.at(-1)?.fecha
    conceptosMeta = diccionarioDesdeConceptos(
      conceptosPorFecha.get(ultimaFecha) || [],
    )
  }

  const meta = {
    fuente: FUENTE,
    fuenteUrl: FUENTE_URL,
    apiUrl: API_BASE,
    openapiUrl: OPENAPI_URL,
    unidad: UNIDAD,
    frecuencia: FRECUENCIA,
    desde: serie[0]?.fecha || null,
    hasta: serie.at(-1)?.fecha || null,
    ultimaActualizacion: ahora.toISOString(),
    conceptos: conceptosMeta,
  }

  return { serie, conceptos, meta }
}
