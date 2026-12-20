import {
  FUENTE_SALARIOS,
  METODOLOGIA_SALARIOS,
  SECTORES_SALARIOS,
} from '@/finanzas/indices/ipc/catalogo.js'
import {
  fechaActualizado,
  periodoMensual,
  valorPublicado,
} from '@/finanzas/indices/ipc/normalizacion/periodos.js'

const CAMPO_TIPO = {
  Indice: 'indice',
  v_m: 'vm',
  v_ia: 'via',
  v_acum: 'vacum',
}

const SECTOR_POR_CODIGO = new Map(
  SECTORES_SALARIOS.map(sector => [sector.codigo, sector.id]),
)

function sectorVacio() {
  return { indice: null, vm: null, via: null, vacum: null }
}

export function construirSalarios(filas, { actualizado } = {}) {
  const porPeriodo = new Map()

  for (const fila of filas || []) {
    const sectorId = SECTOR_POR_CODIGO.get(String(fila.codigo))
    const campo = CAMPO_TIPO[fila.tipo_de_indicador]
    if (!sectorId || !campo) continue

    const periodo = periodoMensual(fila)
    if (!porPeriodo.has(periodo)) {
      const item = { periodo }
      for (const sector of SECTORES_SALARIOS) {
        item[sector.id] = sectorVacio()
      }
      porPeriodo.set(periodo, item)
    }
    porPeriodo.get(periodo)[sectorId][campo] = valorPublicado(fila.valor)
  }

  const series = [...porPeriodo.values()].sort((a, b) =>
    a.periodo.localeCompare(b.periodo),
  )

  return {
    fuente: FUENTE_SALARIOS,
    metodologia: METODOLOGIA_SALARIOS,
    actualizado: actualizado || fechaActualizado(),
    series,
  }
}
