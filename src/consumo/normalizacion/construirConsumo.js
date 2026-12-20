import {
  CANALES,
  FUENTE_AUTOSERVICIOS,
  FUENTE_SUPERMERCADOS,
  JURISDICCIONES_SUPERMERCADOS,
  MEDIOS_DE_PAGO,
  METODOLOGIA_CONSUMO,
  RUBROS_AUTOSERVICIOS,
  RUBROS_SUPERMERCADOS,
  UNIDAD_BOCAS,
  UNIDAD_CONSTANTES,
  UNIDAD_SUPERFICIE,
  UNIDAD_VENTAS,
} from '@/consumo/catalogo.js'

function catalogoPublico(items) {
  return items.map(({ id, nombre, provinciaId }) =>
    provinciaId ? { id, nombre, provinciaId } : { id, nombre },
  )
}

function exigirFechas(mapas, etiqueta) {
  const fechas = [...mapas[0].keys()].sort()
  for (const mapa of mapas.slice(1)) {
    for (const fecha of fechas) {
      if (!mapa.has(fecha)) {
        throw new Error(`${etiqueta} is missing ${fecha}`)
      }
    }
  }
  return fechas
}

function serieNacional(parseado, rubros) {
  const fechas = exigirFechas(
    [parseado.cuadro3, parseado.cuadro4, parseado.cuadro5.nacional],
    'National survey series',
  )
  return fechas.map(fecha => {
    const totales = parseado.cuadro3.get(fecha)
    const canales = parseado.cuadro4.get(fecha)
    const rubro = parseado.cuadro5.nacional.get(fecha)
    return {
      fecha,
      ventasCorrientes: totales.ventasCorrientes,
      ventasConstantes: totales.ventasConstantes,
      rubros: Object.fromEntries(
        rubros.map(item => [item.id, rubro.rubros[item.id]]),
      ),
      mediosDePago: canales.mediosDePago,
      canal: canales.canal,
    }
  })
}

function serieProvincias(parseado) {
  const bocas = new Map(
    parseado.cuadro6.map(fila => [
      `${fila.fecha}|${fila.jurisdiccionId}`,
      fila,
    ]),
  )
  return parseado.cuadro5.porJurisdiccion.map(fila => {
    const extra = bocas.get(`${fila.fecha}|${fila.jurisdiccionId}`)
    if (!extra) {
      throw new Error(
        `Missing outlet data for ${fila.jurisdiccionId} ${fila.fecha}`,
      )
    }
    return {
      fecha: fila.fecha,
      jurisdiccionId: fila.jurisdiccionId,
      ventasCorrientes: extra.ventasCorrientes ?? fila.ventasCorrientes,
      bocas: extra.bocas,
      superficie: extra.superficie,
    }
  })
}

function ultimoValor(serie) {
  const ultimo = serie.at(-1)
  if (!ultimo) return null
  const previo = serie.find(
    fila =>
      fila.fecha ===
      `${Number(ultimo.fecha.slice(0, 4)) - 1}${ultimo.fecha.slice(4)}`,
  )
  const variacionReal =
    ultimo.ventasConstantes != null && previo?.ventasConstantes
      ? Math.round(
          ((ultimo.ventasConstantes - previo.ventasConstantes) /
            previo.ventasConstantes) *
            1000,
        ) / 10
      : null
  return {
    fecha: ultimo.fecha,
    ventasCorrientes: ultimo.ventasCorrientes,
    ventasConstantes: ultimo.ventasConstantes,
    variacionInteranualConstantes: variacionReal,
  }
}

export function construirConsumo(
  { supermercados, autoservicios },
  { actualizado } = {},
) {
  const ventas = serieNacional(supermercados, RUBROS_SUPERMERCADOS)
  const provincias = serieProvincias(supermercados)
  const mayoristas = serieNacional(autoservicios, RUBROS_AUTOSERVICIOS)

  if (!ventas.length) {
    throw new Error('Supermarket normalization produced no rows')
  }
  if (!provincias.length) {
    throw new Error('Supermarket jurisdiction normalization produced no rows')
  }
  if (!mayoristas.length) {
    throw new Error('Wholesale normalization produced no rows')
  }

  const meta = {
    fuente: FUENTE_SUPERMERCADOS,
    actualizado: actualizado || new Date().toISOString().slice(0, 10),
    metodologia: METODOLOGIA_CONSUMO,
    unidad: UNIDAD_VENTAS,
    unidadConstantes: UNIDAD_CONSTANTES,
    unidadBocas: UNIDAD_BOCAS,
    unidadSuperficie: UNIDAD_SUPERFICIE,
    periodoDesde: ventas[0].fecha,
    periodoHasta: ventas.at(-1).fecha,
    rubros: catalogoPublico(RUBROS_SUPERMERCADOS),
    mediosDePago: catalogoPublico(MEDIOS_DE_PAGO),
    canales: catalogoPublico(CANALES),
    jurisdicciones: catalogoPublico(JURISDICCIONES_SUPERMERCADOS),
    autoserviciosMayoristas: {
      fuente: FUENTE_AUTOSERVICIOS,
      periodoDesde: mayoristas[0].fecha,
      periodoHasta: mayoristas.at(-1).fecha,
      rubros: catalogoPublico(RUBROS_AUTOSERVICIOS),
    },
    ultimo: ultimoValor(ventas),
  }

  return { meta, ventas, provincias, mayoristas }
}
