import {
  DESTINOS_EOH,
  FUENTE_TURISMO,
  METODOLOGIA_TURISMO,
  ORIGENES_ETI,
  PAGINA_EOH,
  PAGINA_ETI,
  PASOS_ETI,
  REGIONES_EOH,
} from '@/turismo/catalogo.js'

function ultimoMes(filas) {
  return filas.reduce(
    (max, fila) => (!max || fila.fecha > max ? fila.fecha : max),
    null,
  )
}

function primerMes(filas) {
  return filas.reduce(
    (min, fila) => (!min || fila.fecha < min ? fila.fecha : min),
    null,
  )
}

function filaRegion(fila) {
  return {
    fecha: fila.fecha,
    regionId: fila.tipo === 'total' ? 'total' : fila.id,
    region: fila.tipo === 'total' ? 'Total país' : fila.nombre,
    viajeros: fila.viajeros,
    viajerosResidentes: fila.viajerosResidentes,
    viajerosNoResidentes: fila.viajerosNoResidentes,
    pernoctaciones: fila.pernoctaciones,
    ocupacionHabitaciones: fila.ocupacionHabitaciones,
    ocupacionPlazas: fila.ocupacionPlazas,
    estadiaMedia: fila.estadiaMedia,
    provisorio: fila.provisorio,
  }
}

function filaDestino(fila) {
  return {
    fecha: fila.fecha,
    destinoId: fila.id,
    destino: fila.nombre,
    provinciaId: fila.provinciaId,
    regionId: fila.regionId,
    viajeros: fila.viajeros,
    viajerosResidentes: fila.viajerosResidentes,
    viajerosNoResidentes: fila.viajerosNoResidentes,
    pernoctaciones: fila.pernoctaciones,
    ocupacionHabitaciones: fila.ocupacionHabitaciones,
    ocupacionPlazas: fila.ocupacionPlazas,
    estadiaMedia: fila.estadiaMedia,
    provisorio: fila.provisorio,
  }
}

function filaInternacional(fila) {
  const salida = {
    fecha: fila.fecha,
    tipo: fila.tipo,
    turistas: fila.turistas,
  }
  if (fila.pasoId) {
    salida.pasoId = fila.pasoId
    salida.paso = fila.paso
  }
  if (fila.origenId) {
    salida.origenId = fila.origenId
    salida.origen = fila.origen
  }
  if (fila.pernoctaciones != null) salida.pernoctaciones = fila.pernoctaciones
  if (fila.gasto != null) salida.gasto = fila.gasto
  if (fila.estadiaMedia != null) salida.estadiaMedia = fila.estadiaMedia
  if (fila.saldo != null) salida.saldo = fila.saldo
  return salida
}

function unirInternacional(partes) {
  const vistos = new Set()
  const filas = []
  for (const parte of partes) {
    for (const fila of parte) {
      const clave = [
        fila.fecha,
        fila.tipo,
        fila.pasoId || '',
        fila.origenId || '',
      ].join('|')
      if (vistos.has(clave)) {
        const indice = filas.findIndex(
          item =>
            [
              item.fecha,
              item.tipo,
              item.pasoId || '',
              item.origenId || '',
            ].join('|') === clave,
        )
        if (indice >= 0) filas[indice] = filaInternacional(fila)
        continue
      }
      vistos.add(clave)
      filas.push(filaInternacional(fila))
    }
  }
  return filas.sort((a, b) => {
    if (a.fecha !== b.fecha) return a.fecha < b.fecha ? -1 : 1
    if (a.tipo !== b.tipo) return a.tipo === 'receptivo' ? -1 : 1
    return `${a.pasoId || ''}${a.origenId || ''}`.localeCompare(
      `${b.pasoId || ''}${b.origenId || ''}`,
      'es',
    )
  })
}

export function construirTurismo(parseado, { actualizado } = {}) {
  const eoh = parseado.eoh || []
  const regiones = eoh
    .filter(fila => fila.tipo === 'total' || fila.tipo === 'region')
    .map(filaRegion)
  const destinos = eoh.filter(fila => fila.tipo === 'destino').map(filaDestino)
  const tieneCaba = destinos.some(fila => fila.destinoId === 'caba')
  if (!tieneCaba) {
    for (const fila of eoh.filter(
      item => item.tipo === 'region' && item.id === 'caba',
    )) {
      destinos.push(
        filaDestino({
          ...fila,
          id: 'caba',
          nombre: 'Ciudad de Buenos Aires',
          provinciaId: '02',
          regionId: 'caba',
        }),
      )
    }
    destinos.sort((a, b) => {
      if (a.fecha !== b.fecha) return a.fecha < b.fecha ? -1 : 1
      return a.destinoId.localeCompare(b.destinoId, 'es')
    })
  }
  const internacional = unirInternacional(parseado.internacional || [])

  if (!regiones.length) throw new Error('EOH region series is empty')
  if (!destinos.length) throw new Error('EOH destination series is empty')
  if (!internacional.length) {
    throw new Error('ETI international series is empty')
  }

  const destinosCatalogo = [
    ...new Map(
      destinos.map(fila => [
        fila.destinoId,
        {
          id: fila.destinoId,
          nombre: fila.destino,
          provinciaId: fila.provinciaId,
          regionId: fila.regionId,
        },
      ]),
    ).values(),
  ].sort((a, b) => a.id.localeCompare(b.id, 'es'))

  const origenes = [
    ...new Map(
      [
        ...ORIGENES_ETI,
        ...internacional
          .filter(fila => fila.origenId)
          .map(fila => ({ id: fila.origenId, nombre: fila.origen })),
      ].map(item => [item.id, item]),
    ).values(),
  ]

  const meta = {
    fuente: FUENTE_TURISMO,
    actualizado: actualizado || new Date().toISOString().slice(0, 10),
    metodologia: METODOLOGIA_TURISMO,
    paginas: { eoh: PAGINA_EOH, eti: PAGINA_ETI },
    ultimoMes: {
      hoteleriaRegiones: ultimoMes(regiones),
      hoteleriaDestinos: ultimoMes(destinos),
      internacional: ultimoMes(internacional),
    },
    cobertura: {
      hoteleriaRegiones: {
        desde: primerMes(regiones),
        hasta: ultimoMes(regiones),
      },
      hoteleriaDestinos: {
        desde: primerMes(destinos),
        hasta: ultimoMes(destinos),
      },
      internacional: {
        desde: primerMes(internacional),
        hasta: ultimoMes(internacional),
      },
    },
    regiones: [
      { id: 'total', nombre: 'Total país', provincias: [] },
      ...REGIONES_EOH.map(({ id, nombre, provincias }) => ({
        id,
        nombre,
        provincias,
      })),
    ],
    destinos: destinosCatalogo.length
      ? destinosCatalogo
      : DESTINOS_EOH.map(({ id, nombre, provinciaId, regionId }) => ({
          id,
          nombre,
          provinciaId,
          regionId,
        })),
    pasos: PASOS_ETI.filter(paso =>
      internacional.some(fila => fila.pasoId === paso.id),
    ),
    origenes,
  }

  return { regiones, destinos, internacional, meta }
}
