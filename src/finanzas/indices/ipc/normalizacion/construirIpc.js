import {
  FUENTE_IPC,
  METODOLOGIA_IPC,
  ORDEN_NIVEL,
  REGIONES_IPC,
} from '@/finanzas/indices/ipc/catalogo.js'
import {
  claveDescripcion,
  ponderacionesConNacional,
} from '@/finanzas/indices/ipc/parseo/parsearPonderaciones.js'
import {
  fechaActualizado,
  idApertura,
  periodoMensual,
  valorPublicado,
} from '@/finanzas/indices/ipc/normalizacion/periodos.js'

const CAMPO_TIPO = {
  Indice: 'indice',
  v_m: 'vm',
  v_ia: 'via',
  v_acum: 'vacum',
}

const REGION_POR_FUENTE = new Map(
  REGIONES_IPC.map(region => [region.fuente, region]),
)

function regionDeFila(fila) {
  return REGION_POR_FUENTE.get(fila.region) || null
}

function codigoPadre(nivel, codigo) {
  if (nivel === 'Nivel General') return null
  if (nivel === 'Categoría' || nivel === 'División') return '0'
  const partes = String(codigo || '').split('.')
  if (nivel === 'Grupo') return partes[0] || null
  if (nivel === 'Clase') return partes.slice(0, 2).join('.')
  return null
}

function buscarPonderaciones(apertura, ponderaciones) {
  if (!ponderaciones) return undefined

  if (
    apertura.clasificador === 'COICOP Argentina 2019' ||
    apertura.codigo === '0'
  ) {
    let codigo = apertura.codigo
    while (codigo) {
      const hallado = ponderaciones.porCodigo?.get(codigo)
      if (hallado) {
        return ponderacionesConNacional(hallado, ponderaciones.importancia)
      }
      if (!codigo.includes('.')) break
      codigo = codigo.split('.').slice(0, -1).join('.')
    }
  }

  const porDescripcion = ponderaciones.porDescripcion?.get(
    claveDescripcion(apertura.descripcion),
  )
  if (porDescripcion) {
    return ponderacionesConNacional(porDescripcion, ponderaciones.importancia)
  }

  return undefined
}

function compararAperturas(a, b) {
  const nivel = (ORDEN_NIVEL[a.nivel] ?? 9) - (ORDEN_NIVEL[b.nivel] ?? 9)
  if (nivel !== 0) return nivel
  const clasificador = a.clasificador.localeCompare(b.clasificador)
  if (clasificador !== 0) return clasificador
  return a.codigo.localeCompare(b.codigo, 'es', { numeric: true })
}

export function construirIpc(filas, { ponderaciones, actualizado } = {}) {
  const aperturasMap = new Map()
  const seriesMap = new Map()
  let ultimoPeriodo = null

  for (const fila of filas || []) {
    const campo = CAMPO_TIPO[fila.tipo_de_indicador]
    if (!campo) continue
    const region = regionDeFila(fila)
    if (!region) continue

    const periodo = periodoMensual(fila)
    if (!ultimoPeriodo || periodo > ultimoPeriodo) ultimoPeriodo = periodo

    const aperturaId = idApertura(fila.clasificador, fila.codigo)
    if (!aperturasMap.has(aperturaId)) {
      aperturasMap.set(aperturaId, {
        id: aperturaId,
        clasificador: fila.clasificador,
        nivel: fila.nivel,
        codigo: String(fila.codigo),
        descripcion: fila.descripcion,
      })
    }

    const clave = `${periodo}|${region.id}|${aperturaId}`
    if (!seriesMap.has(clave)) {
      seriesMap.set(clave, {
        periodo,
        regionId: region.id,
        aperturaId,
        indice: null,
        vm: null,
        via: null,
        vacum: null,
      })
    }
    seriesMap.get(clave)[campo] = valorPublicado(fila.valor)
  }

  const idsPorCodigo = new Map()
  for (const apertura of aperturasMap.values()) {
    idsPorCodigo.set(`${apertura.clasificador}|${apertura.codigo}`, apertura.id)
    if (apertura.nivel === 'Nivel General') {
      idsPorCodigo.set('IPC|0', apertura.id)
    }
  }

  const aperturas = [...aperturasMap.values()]
    .map(apertura => {
      const padreCodigo = codigoPadre(apertura.nivel, apertura.codigo)
      let padreId = null
      if (padreCodigo === '0') {
        padreId = idsPorCodigo.get('IPC|0') || null
      } else if (padreCodigo) {
        padreId =
          idsPorCodigo.get(`COICOP Argentina 2019|${padreCodigo}`) ||
          idsPorCodigo.get(
            `COICOP Argentina 2019|${padreCodigo.split('.')[0]}`,
          ) ||
          idsPorCodigo.get('IPC|0') ||
          null
      }

      const item = {
        ...apertura,
        padreId,
      }
      const pesos = buscarPonderaciones(apertura, ponderaciones)
      if (pesos) item.ponderaciones = pesos
      return item
    })
    .sort(compararAperturas)

  const series = [...seriesMap.values()].sort((a, b) => {
    const periodo = a.periodo.localeCompare(b.periodo)
    if (periodo !== 0) return periodo
    const region = a.regionId.localeCompare(b.regionId)
    if (region !== 0) return region
    return a.aperturaId.localeCompare(b.aperturaId)
  })

  return {
    resumen: {
      fuente: FUENTE_IPC,
      actualizado: actualizado || fechaActualizado(),
      metodologia: METODOLOGIA_IPC,
      regiones: REGIONES_IPC.map(({ id, nombre }) => ({ id, nombre })),
      aperturas,
      ultimo: { periodo: ultimoPeriodo },
    },
    series,
  }
}
