import {
  ANIO_BASE_EMAE,
  FUENTE_EMAE,
  METODOLOGIA_EMAE,
  SECTORES_EMAE,
  SERIES_GENERAL,
  TIPO_INDICE_SECTOR,
  TIPO_YOY_SECTOR,
} from '@/actividad/emae/catalogo.js'
import { aplicarVariacionMensualDesest } from '@/actividad/emae/normalizacion/filasEmae.js'
import {
  fechaActualizado,
  periodoMensual,
  valorPublicado,
} from '@/actividad/emae/normalizacion/periodos.js'

const CAMPO_POR_DESCRIPCION = new Map(
  SERIES_GENERAL.map(serie => [serie.descripcion, serie.campo]),
)

const SECTOR_POR_ID = new Map(SECTORES_EMAE.map(sector => [sector.id, sector]))

function catalogoSectores(ids) {
  const conocidos = SECTORES_EMAE.filter(sector => ids.has(sector.id))
  const extra = [...ids]
    .filter(id => !SECTOR_POR_ID.has(id))
    .sort((a, b) => a.localeCompare(b, 'es'))
    .map(id => ({
      id,
      nombre: id,
      nombreCorto: id,
    }))
  return [...conocidos, ...extra].map(({ id, nombre, nombreCorto }) => ({
    id,
    nombre,
    nombreCorto,
  }))
}

function seriesPresentes(filas) {
  const presentes = new Set()
  for (const fila of filas || []) {
    const campo = CAMPO_POR_DESCRIPCION.get(fila.tipo_de_indicador_descripcion)
    if (campo) presentes.add(campo)
  }
  return SERIES_GENERAL.map(serie => serie.campo).filter(campo =>
    presentes.has(campo),
  )
}

export function construirEmae(
  filasGeneral,
  filasSectores,
  { actualizado, fuente, variacionMensualDesdeDesest = false } = {},
) {
  let camposGeneral = seriesPresentes(filasGeneral)
  if (
    variacionMensualDesdeDesest &&
    camposGeneral.includes('desestacionalizada') &&
    !camposGeneral.includes('variacionMensual')
  ) {
    camposGeneral = SERIES_GENERAL.map(serie => serie.campo).filter(
      campo => camposGeneral.includes(campo) || campo === 'variacionMensual',
    )
  }
  const seriesMap = new Map()

  for (const fila of filasGeneral || []) {
    const campo = CAMPO_POR_DESCRIPCION.get(fila.tipo_de_indicador_descripcion)
    if (!campo) continue
    const fecha = periodoMensual(fila)
    if (!seriesMap.has(fecha)) {
      const item = { fecha }
      for (const serie of camposGeneral) item[serie] = null
      seriesMap.set(fecha, item)
    }
    seriesMap.get(fecha)[campo] = valorPublicado(fila.valor)
  }

  let general = [...seriesMap.values()].sort((a, b) =>
    a.fecha.localeCompare(b.fecha),
  )
  if (variacionMensualDesdeDesest) {
    general = aplicarVariacionMensualDesest(general)
  }

  const sectoresMap = new Map()
  const idsSectores = new Set()
  let hayIndice = false
  let hayYoY = false

  for (const fila of filasSectores || []) {
    if (
      fila.tipo_de_indicador !== TIPO_INDICE_SECTOR &&
      fila.tipo_de_indicador !== TIPO_YOY_SECTOR
    ) {
      continue
    }
    const fecha = periodoMensual(fila)
    const sectorId = String(fila.codigo || '')
    if (!sectorId) continue
    idsSectores.add(sectorId)
    const clave = `${fecha}|${sectorId}`
    if (!sectoresMap.has(clave)) {
      const catalogo = SECTOR_POR_ID.get(sectorId)
      sectoresMap.set(clave, {
        fecha,
        sectorId,
        sector: catalogo?.nombre || fila.descripcion || sectorId,
        indice: null,
        variacionInteranual: null,
      })
    }
    const item = sectoresMap.get(clave)
    if (fila.descripcion) item.sector = fila.descripcion
    if (fila.tipo_de_indicador === TIPO_INDICE_SECTOR) {
      hayIndice = true
      item.indice = valorPublicado(fila.valor)
    } else {
      hayYoY = true
      item.variacionInteranual = valorPublicado(fila.valor)
    }
  }

  const sectores = [...sectoresMap.values()]
    .map(item => {
      const fila = {
        fecha: item.fecha,
        sectorId: item.sectorId,
        sector: item.sector,
      }
      if (hayIndice) fila.indice = item.indice
      if (hayYoY) fila.variacionInteranual = item.variacionInteranual
      return fila
    })
    .sort((a, b) => {
      const fecha = a.fecha.localeCompare(b.fecha)
      if (fecha !== 0) return fecha
      return a.sectorId.localeCompare(b.sectorId, 'es')
    })

  const ultimoMes = general.at(-1)?.fecha || sectores.at(-1)?.fecha || null
  const catalogo = catalogoSectores(idsSectores)

  const notas = [METODOLOGIA_EMAE]
  const faltantes = SERIES_GENERAL.map(serie => serie.campo).filter(
    campo => !camposGeneral.includes(campo),
  )
  if (faltantes.length) {
    notas.push(
      `INDEC no publicó estas series del nivel general y se omiten: ${faltantes.join(', ')}.`,
    )
  }
  if (!hayIndice) {
    notas.push('INDEC no publicó el índice sectorial; se omite indice.')
  }
  if (!hayYoY) {
    notas.push(
      'INDEC no publicó la variación interanual sectorial; se omite variacionInteranual.',
    )
  }

  return {
    general,
    sectores,
    meta: {
      fuente: fuente || FUENTE_EMAE,
      actualizado: actualizado || fechaActualizado(),
      anioBase: ANIO_BASE_EMAE,
      ultimoMes,
      metodologia: notas.join(' '),
      sectores: catalogo,
    },
  }
}
