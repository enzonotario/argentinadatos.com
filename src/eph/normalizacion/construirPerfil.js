import { PAGINA_MERCADO_EPH } from '@/eph/catalogo.js'
import {
  CATEGORIAS_INFORMALIDAD,
  DIMENSIONES_DESOCUPADOS,
  DIMENSIONES_OCUPADOS,
  FUENTE_PERFIL,
  GRUPOS_PERFIL,
  METODOLOGIA_PERFIL,
  RECURSOS_PERFIL,
  SECTORES_INFORMALIDAD,
} from '@/eph/catalogoPerfil.js'
import { fechaActualizado } from '@/eph/normalizacion/periodos.js'

function cobertura(filas) {
  return {
    desde: filas[0]?.periodo ?? null,
    hasta: filas.at(-1)?.periodo ?? null,
  }
}

function catalogoDimensiones(dimensiones, base) {
  return dimensiones.map(dimension => ({
    id: dimension.id,
    nombre: dimension.nombre,
    base: dimension.base || base,
    categorias: dimension.categorias.map(({ id, nombre }) => ({ id, nombre })),
  }))
}

export function construirPerfil(parseado, { actualizado, fuenteUrl } = {}) {
  const recursos = {}
  for (const { id } of RECURSOS_PERFIL) {
    const filas = parseado?.[id] || []
    if (!filas.length) {
      throw new Error(`EPH labor profile resource ${id} is empty`)
    }
    recursos[id] = filas
  }

  const meta = {
    fuente: FUENTE_PERFIL,
    fuenteUrl: fuenteUrl || PAGINA_MERCADO_EPH,
    metodologia: METODOLOGIA_PERFIL,
    actualizado: actualizado || fechaActualizado(),
    ultimoPeriodo: recursos.poblacion.at(-1).periodo,
    periodosProvisorios: parseado.provisorios || [],
    cobertura: Object.fromEntries(
      Object.entries(recursos).map(([id, filas]) => [id, cobertura(filas)]),
    ),
    recursos: RECURSOS_PERFIL,
    grupos: GRUPOS_PERFIL.map(({ id, nombre }) => ({ id, nombre })),
    dimensiones: {
      ocupados: catalogoDimensiones(DIMENSIONES_OCUPADOS, 'Población ocupada'),
      desocupados: catalogoDimensiones(
        DIMENSIONES_DESOCUPADOS,
        'Población desocupada',
      ),
      informalidad: [
        {
          id: 'categoria-ocupacional',
          nombre: 'Categoría ocupacional',
          categorias: CATEGORIAS_INFORMALIDAD.map(
            ({ id, nombre, campo, padre }) => ({
              id,
              nombre,
              campo,
              padre: padre || null,
            }),
          ),
        },
        {
          id: 'sector-unidad-productiva',
          nombre: 'Sector de la unidad productiva',
          categorias: SECTORES_INFORMALIDAD.map(({ id, nombre, campo }) => ({
            id,
            nombre,
            campo,
          })),
        },
      ],
    },
    notas: parseado.notas || [],
  }

  return { meta, ...recursos }
}

export function compararConSeries(grupos, series) {
  const referencia = new Map(
    (series || [])
      .filter(fila => fila.aglomeradoId === '00')
      .map(fila => [fila.periodo, fila]),
  )
  const diferencias = []
  for (const fila of grupos) {
    if (fila.grupo !== 'total') continue
    const otra = referencia.get(fila.periodo)
    if (!otra) continue
    for (const campo of ['actividad', 'empleo', 'desocupacion']) {
      if (fila[campo] !== otra[campo]) {
        diferencias.push({
          periodo: fila.periodo,
          campo,
          perfil: fila[campo],
          series: otra[campo],
        })
      }
    }
  }
  return diferencias
}
