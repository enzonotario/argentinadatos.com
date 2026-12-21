import {
  FUENTE_INGRESOS,
  METODOLOGIA_INGRESOS,
  PAGINA_INGRESOS_EPH,
} from '@/eph/catalogo.js'
import { metadatosArea } from '@/eph/normalizacion/areas.js'
import { fechaActualizado } from '@/eph/normalizacion/periodos.js'

function ordenPeriodo(a, b) {
  const periodo = String(a.periodo || '').localeCompare(String(b.periodo || ''))
  if (periodo !== 0) return periodo
  const tipo = String(a.tipo || '').localeCompare(String(b.tipo || ''))
  if (tipo !== 0) return tipo
  return Number(a.decil || 0) - Number(b.decil || 0)
}

function cobertura(filas) {
  if (!filas.length) return { desde: null, hasta: null }
  const ordenadas = [...filas].sort(ordenPeriodo)
  return {
    desde: ordenadas[0].periodo,
    hasta: ordenadas.at(-1).periodo,
  }
}

export function construirIngresos(
  { deciles, totales, gini, brechas, medianas, regiones },
  { actualizado } = {},
) {
  const decilesPublicados = [...(deciles || [])]
    .map(fila => ({
      periodo: fila.periodo,
      tipo: fila.tipo,
      decil: fila.decil,
      ingresoMedio: fila.ingresoMedio,
      participacion: fila.participacion,
      limiteInferior: fila.limiteInferior,
      limiteSuperior: fila.limiteSuperior,
    }))
    .sort(ordenPeriodo)

  const periodos = new Map()
  for (const total of totales || []) {
    const clave = `${total.periodo}|${total.tipo}`
    periodos.set(clave, {
      periodo: total.periodo,
      anio: total.anio,
      trimestre: total.trimestre,
      tipo: total.tipo,
      ingresoMedio: total.ingresoMedio,
    })
  }

  const desigualdad = [...periodos.values()]
    .map(fila => {
      const esPerCapita = fila.tipo === 'per-capita-familiar'
      const giniFila = esPerCapita ? gini?.get(fila.periodo) : null
      const brechaFila = esPerCapita ? brechas?.get(fila.periodo) : null
      const medianaFila = esPerCapita ? medianas?.get(fila.periodo) : null
      return {
        periodo: fila.periodo,
        tipo: fila.tipo,
        gini: giniFila?.gini ?? medianaFila?.gini ?? null,
        brecha: brechaFila?.brecha ?? null,
        ingresoMedio: fila.ingresoMedio,
        ingresoMediano: medianaFila?.ingresoMediano ?? null,
      }
    })
    .sort(ordenPeriodo)

  const regionesPublicadas = [...(regiones || [])]
    .map(fila => {
      const meta = metadatosArea(fila.area)
      return {
        periodo: fila.periodo,
        aglomeradoId: meta.id,
        nombre: meta.nombre,
        tipo: meta.tipo,
        provinciaId: meta.provinciaId,
        lat: meta.lat,
        lon: meta.lon,
        gini: fila.gini,
        ingresoMedio: fila.ingresoMedio,
      }
    })
    .sort((a, b) => {
      const periodo = a.periodo.localeCompare(b.periodo)
      if (periodo !== 0) return periodo
      return a.aglomeradoId.localeCompare(b.aglomeradoId)
    })

  const ultimoPerCapita = [...desigualdad]
    .filter(fila => fila.tipo === 'per-capita-familiar')
    .at(-1)
  const ultimoIndividual = [...desigualdad]
    .filter(fila => fila.tipo === 'individual')
    .at(-1)

  const meta = {
    fuente: FUENTE_INGRESOS,
    metodologia: METODOLOGIA_INGRESOS,
    actualizado: actualizado || fechaActualizado(),
    pagina: PAGINA_INGRESOS_EPH,
    ultimoPeriodo: ultimoPerCapita?.periodo || null,
    cobertura: {
      deciles: cobertura(decilesPublicados),
      desigualdad: cobertura(desigualdad),
      regiones: cobertura(regionesPublicadas),
    },
    ultimo: {
      perCapitaFamiliar: ultimoPerCapita || null,
      individual: ultimoIndividual || null,
    },
  }

  return {
    meta,
    deciles: decilesPublicados,
    desigualdad,
    regiones: regionesPublicadas,
  }
}
