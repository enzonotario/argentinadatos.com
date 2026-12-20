import {
  FUENTE_CANASTAS,
  FUENTE_CRIANZA,
  HOGARES_REFERENCIA,
  METODOLOGIA_CANASTAS,
  METODOLOGIA_CRIANZA,
  METODOLOGIA_HOGARES,
  REGIONES_CANASTAS,
  TRAMOS_CRIANZA,
  UNIDADES_CONSUMIDORAS,
} from '@/finanzas/indices/canastas/catalogo.js'
import {
  fechaActualizado,
  periodoMensual,
  slugTexto,
  valorPublicado,
} from '@/finanzas/indices/ipc/normalizacion/periodos.js'

const REGION_POR_FUENTE = new Map(
  REGIONES_CANASTAS.map(region => [region.fuente, region]),
)

const HOGAR_POR_CODIGO = new Map()
for (const hogar of HOGARES_REFERENCIA) {
  HOGAR_POR_CODIGO.set(hogar.codigoCba, { hogar, campo: 'cba' })
  HOGAR_POR_CODIGO.set(hogar.codigoCbt, { hogar, campo: 'cbt' })
}

function regionDeFila(fila) {
  const conocida = REGION_POR_FUENTE.get(fila.region)
  if (conocida) return conocida
  if (!fila.region) return null
  return {
    id: slugTexto(fila.region),
    nombre: fila.region,
    fuente: fila.region,
  }
}

export function fechaMensual(fila) {
  const periodo =
    fila?.Periodo || fila?.periodo
      ? periodoMensual({
          periodo: fila.Periodo || fila.periodo,
          anio: fila.anio,
          mes: fila.Mes ?? fila.mes,
        })
      : periodoMensual({ anio: fila?.anio, mes: fila?.Mes ?? fila?.mes })
  return `${periodo}-01`
}

function redondear(valor, decimales = 2) {
  if (valor == null) return null
  const factor = 10 ** decimales
  return Math.round((valor + Number.EPSILON) * factor) / factor
}

function compararFechaRegion(a, b) {
  const fecha = a.fecha.localeCompare(b.fecha)
  if (fecha !== 0) return fecha
  return a.region.localeCompare(b.region)
}

function hogaresPublicos() {
  return HOGARES_REFERENCIA.map(
    ({
      id,
      nombre,
      integrantes,
      adultosEquivalentes,
      descripcion,
      composicion,
    }) => ({
      id,
      nombre,
      integrantes,
      adultosEquivalentes,
      descripcion,
      composicion,
    }),
  )
}

export function construirCanastas(filas, { actualizado } = {}) {
  const seriesMap = new Map()
  const hogaresMap = new Map()
  const regionesMap = new Map()
  let ultimaFecha = null

  for (const fila of filas || []) {
    const region = regionDeFila(fila)
    if (!region) continue

    const fecha = fechaMensual(fila)
    if (!ultimaFecha || fecha > ultimaFecha) ultimaFecha = fecha
    if (!regionesMap.has(region.id)) {
      regionesMap.set(region.id, { id: region.id, nombre: region.nombre })
    }

    if (fila.nivel === 'Adulto equivalente') {
      const clave = `${fecha}|${region.id}`
      if (!seriesMap.has(clave)) {
        seriesMap.set(clave, {
          fecha,
          region: region.id,
          cba: null,
          cbt: null,
          inversaCoeficienteEngel: null,
        })
      }
      const item = seriesMap.get(clave)
      const valor = valorPublicado(fila.valor)
      if (fila.codigo === 'CBA' && fila.tipo_de_indicador === 'CBA') {
        item.cba = valor
      } else if (fila.codigo === 'CBT' && fila.tipo_de_indicador === 'CBT') {
        item.cbt = valor
      } else if (fila.codigo === 'ICE' && fila.tipo_de_indicador === 'ICE') {
        item.inversaCoeficienteEngel = valor
      }
      continue
    }

    const hogarInfo = HOGAR_POR_CODIGO.get(fila.codigo)
    if (!hogarInfo || fila.nivel !== 'Hogar') continue

    const clave = `${fecha}|${region.id}|${hogarInfo.hogar.id}`
    if (!hogaresMap.has(clave)) {
      hogaresMap.set(clave, {
        fecha,
        region: region.id,
        hogar: hogarInfo.hogar.id,
        adultosEquivalentes: hogarInfo.hogar.adultosEquivalentes,
        cba: null,
        cbt: null,
      })
    }
    hogaresMap.get(clave)[hogarInfo.campo] = valorPublicado(fila.valor)
  }

  const series = [...seriesMap.values()].sort(compararFechaRegion)

  for (const adulto of series) {
    for (const hogar of HOGARES_REFERENCIA) {
      const clave = `${adulto.fecha}|${adulto.region}|${hogar.id}`
      if (!hogaresMap.has(clave)) {
        hogaresMap.set(clave, {
          fecha: adulto.fecha,
          region: adulto.region,
          hogar: hogar.id,
          adultosEquivalentes: hogar.adultosEquivalentes,
          cba: null,
          cbt: null,
        })
      }
      const item = hogaresMap.get(clave)
      if (item.cba == null && adulto.cba != null) {
        item.cba = redondear(adulto.cba * hogar.adultosEquivalentes)
      }
      if (item.cbt == null && adulto.cbt != null) {
        item.cbt = redondear(adulto.cbt * hogar.adultosEquivalentes)
      }
    }
  }

  const hogares = [...hogaresMap.values()].sort((a, b) => {
    const base = compararFechaRegion(a, b)
    if (base !== 0) return base
    return a.hogar.localeCompare(b.hogar)
  })

  const regiones = [...regionesMap.values()].sort((a, b) =>
    a.id.localeCompare(b.id),
  )

  return {
    meta: {
      fuente: FUENTE_CANASTAS,
      actualizado: actualizado || fechaActualizado(),
      metodologia: METODOLOGIA_CANASTAS,
      unidad: 'Pesos argentinos por adulto equivalente',
      regiones,
      hogares: hogaresPublicos(),
      unidadesConsumidoras: UNIDADES_CONSUMIDORAS,
      fuenteUnidadesConsumidoras:
        'INDEC. Metodología n.º 22, anexo 7.1, y hoja Tabla de adulto equivalente de serie_cba_cbt.xls.',
      ultimo: { fecha: ultimaFecha },
    },
    series,
    hogaresMeta: {
      fuente: FUENTE_CANASTAS,
      actualizado: actualizado || fechaActualizado(),
      metodologia: METODOLOGIA_HOGARES,
      regiones,
      hogares: hogaresPublicos(),
      unidadesConsumidoras: UNIDADES_CONSUMIDORAS,
      ultimo: { fecha: ultimaFecha },
    },
    hogares,
  }
}

export function construirCrianza(filas) {
  const series = []

  for (const fila of filas || []) {
    const fecha = fechaMensual(fila)
    for (const tramo of TRAMOS_CRIANZA) {
      series.push({
        fecha,
        tramo: tramo.id,
        bienesServicios: valorPublicado(fila[tramo.bienes]),
        cuidado: valorPublicado(fila[tramo.cuidado]),
        total: valorPublicado(fila[tramo.total]),
      })
    }
  }

  series.sort((a, b) => {
    const fecha = a.fecha.localeCompare(b.fecha)
    if (fecha !== 0) return fecha
    return (
      TRAMOS_CRIANZA.findIndex(tramo => tramo.id === a.tramo) -
      TRAMOS_CRIANZA.findIndex(tramo => tramo.id === b.tramo)
    )
  })

  return {
    fuente: FUENTE_CRIANZA,
    metodologia: METODOLOGIA_CRIANZA,
    series,
  }
}
