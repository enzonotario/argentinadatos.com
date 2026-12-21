import * as XLSX from 'xlsx'
import { ORIGENES_ETI } from '@/turismo/catalogo.js'
import {
  anioDesdeEtiqueta,
  claveCelda,
  enteroTurismo,
  esFilaPie,
  fechaDesdeCelda,
  fechaMensual,
  mesDesdeEtiqueta,
  milesAUnidades,
  numeroTurismo,
  redondear,
  slugTurismo,
  textoCelda,
} from '@/turismo/parseo/valores.js'

function leerLibro(buffer) {
  return XLSX.read(buffer, { type: 'buffer', cellDates: false })
}

function filasDeHoja(libro, nombre) {
  return XLSX.utils.sheet_to_json(libro.Sheets[nombre], {
    header: 1,
    raw: true,
    defval: null,
  })
}

function origenDesdeNombre(nombre) {
  const clave = claveCelda(nombre)
  const conocido = ORIGENES_ETI.find(
    item =>
      claveCelda(item.nombre) === clave || item.id === slugTurismo(nombre),
  )
  if (conocido) return conocido
  if (!clave) return null
  return { id: slugTurismo(nombre), nombre: textoCelda(nombre) }
}

export function parsearSaldoEti(buffer) {
  const libro = leerLibro(buffer)
  const filas = filasDeHoja(libro, libro.SheetNames[0])
  const series = []
  for (const fila of filas) {
    const fecha = fechaDesdeCelda(fila?.[0])
    if (!fecha) continue
    const receptivo = enteroTurismo(fila[1])
    const emisivo = enteroTurismo(fila[2])
    const saldo = enteroTurismo(fila[3])
    if (receptivo == null && emisivo == null) continue
    series.push({
      fecha,
      tipo: 'receptivo',
      pasoId: 'total-vias',
      paso: 'Total de vías',
      origenId: null,
      origen: null,
      turistas: receptivo,
      pernoctaciones: null,
      gasto: null,
      estadiaMedia: null,
    })
    series.push({
      fecha,
      tipo: 'emisivo',
      pasoId: 'total-vias',
      paso: 'Total de vías',
      origenId: null,
      origen: null,
      turistas: emisivo,
      pernoctaciones: null,
      gasto: null,
      estadiaMedia: null,
      saldo,
    })
  }
  if (!series.length) throw new Error('ETI national series is empty')
  return series
}

function columnasTuristasVia(filaGrupos, filaMetricas) {
  const grupos = []
  let grupoActual = null
  for (let columna = 0; columna < (filaGrupos || []).length; columna++) {
    const clave = claveCelda(filaGrupos[columna])
    if (
      clave === 'visitantes' ||
      clave === 'turistas' ||
      clave === 'excursionistas'
    ) {
      grupoActual = clave
    }
    grupos[columna] = grupoActual
  }
  const columnas = []
  for (let columna = 0; columna < (filaMetricas || []).length; columna++) {
    if (grupos[columna] !== 'turistas') continue
    const clave = claveCelda(filaMetricas[columna])
    if (clave === 'total')
      columnas.push({ columna, pasoId: 'total-vias', paso: 'Total de vías' })
    if (clave === 'aerea')
      columnas.push({ columna, pasoId: 'via-aerea', paso: 'Vía aérea' })
    if (
      clave === 'fluvial' ||
      clave.includes('fluvial') ||
      clave.includes('maritim')
    ) {
      columnas.push({
        columna,
        pasoId: 'via-fluvial',
        paso: 'Vía fluvial/marítima',
      })
    }
    if (clave === 'terrestre') {
      columnas.push({ columna, pasoId: 'via-terrestre', paso: 'Vía terrestre' })
    }
  }
  return columnas
}

export function parsearViasEti(buffer, tipo) {
  const libro = leerLibro(buffer)
  const filas = filasDeHoja(libro, libro.SheetNames[0])
  const filaGrupos = filas.findIndex(fila =>
    (fila || []).some(celda => claveCelda(celda) === 'turistas'),
  )
  const filaMetricas = filaGrupos + 1
  if (filaGrupos < 0) throw new Error(`Missing tourist headers in ${tipo} vias`)
  const columnas = columnasTuristasVia(filas[filaGrupos], filas[filaMetricas])
  if (!columnas.length)
    throw new Error(`Missing tourist via columns in ${tipo}`)

  const series = []
  let anio = null
  for (const fila of filas) {
    const etiqueta = textoCelda(fila?.[0])
    if (esFilaPie(etiqueta)) break
    const anioFila = anioDesdeEtiqueta(etiqueta)
    if (anioFila && claveCelda(etiqueta).startsWith('ano')) {
      anio = anioFila
      continue
    }
    const mes = mesDesdeEtiqueta(etiqueta)
    if (!mes || !anio) continue
    const fecha = fechaMensual(anio, mes.mes)
    for (const columna of columnas) {
      if (columna.pasoId === 'total-vias') continue
      series.push({
        fecha,
        tipo,
        pasoId: columna.pasoId,
        paso: columna.paso,
        origenId: null,
        origen: null,
        turistas: milesAUnidades(fila[columna.columna]),
        pernoctaciones: null,
        gasto: null,
        estadiaMedia: null,
      })
    }
  }
  return series
}

function esNombreOrigen(valor) {
  const clave = claveCelda(valor)
  if (!clave || clave === 'periodo' || clave.startsWith('variacion'))
    return false
  if (
    clave.includes('residencia') ||
    clave.includes('destino') ||
    clave === 'total'
  ) {
    return clave === 'total'
  }
  return Boolean(origenDesdeNombre(valor))
}

function filaConOrigenes(filas) {
  return filas.findIndex(fila =>
    (fila || []).some(celda => {
      const clave = claveCelda(celda)
      return clave === 'brasil' || clave === 'bolivia' || clave === 'chile'
    }),
  )
}

function filaConMetricas(filas, desde) {
  for (let i = desde; i < Math.min(filas.length, desde + 4); i++) {
    if (
      (filas[i] || []).some(celda => {
        const clave = claveCelda(celda)
        return (
          clave.includes('llegada de turistas') ||
          clave.includes('arribo de turistas') ||
          clave.includes('salida de turistas') ||
          clave.includes('total de turistas')
        )
      })
    ) {
      return i
    }
  }
  return -1
}

function columnasOrigen(filaNombres, filaMetricas, filaTotales) {
  const bloques = []
  const ancho = Math.max(
    filaNombres.length,
    filaMetricas.length,
    filaTotales.length,
  )
  let actual = null

  const abrir = (origenId, origen) => {
    if (actual?.turistas != null) bloques.push(actual)
    actual = {
      origenId,
      origen,
      turistas: null,
      pernoctaciones: null,
      estadiaMedia: null,
      gasto: null,
    }
  }

  for (let columna = 0; columna < ancho; columna++) {
    const nombre = textoCelda(filaNombres[columna] || filaTotales[columna])
    const claveNombre = claveCelda(nombre)
    if (
      claveNombre === 'total' ||
      claveNombre.startsWith('total de turistas')
    ) {
      abrir(null, null)
    } else if (esNombreOrigen(nombre) && claveNombre !== 'total') {
      const origen = origenDesdeNombre(nombre)
      abrir(origen.id, origen.nombre)
    }

    if (!actual) continue
    const metrica = claveCelda(filaMetricas[columna])
    if (
      metrica.includes('llegada de turistas') ||
      metrica.includes('arribo de turistas') ||
      metrica.includes('salida de turistas') ||
      metrica.includes('total de turistas') ||
      (!filaMetricas.length && actual.turistas == null)
    ) {
      if (actual.turistas == null) actual.turistas = columna
    }
    if (metrica.includes('pernoct')) actual.pernoctaciones = columna
    if (metrica.includes('estadia')) actual.estadiaMedia = columna
    if (metrica.includes('gasto total')) actual.gasto = columna
  }
  if (actual?.turistas != null) bloques.push(actual)
  return bloques
}

function parsearTablaOrigen(filas, { tipo, pasoId, paso, miles = true }) {
  const filaNombres = filaConOrigenes(filas)
  if (filaNombres < 0) return []
  const filaTotales = Math.max(0, filaNombres - 1)
  const filaMetricas = filaConMetricas(filas, filaNombres)
  const bloques = columnasOrigen(
    filas[filaNombres] || [],
    filaMetricas >= 0 ? filas[filaMetricas] || [] : [],
    filas[filaTotales] || [],
  )
  if (!bloques.length) {
    const totalCol = (filas[filaTotales] || []).findIndex(celda =>
      claveCelda(celda).startsWith('total de turistas'),
    )
    if (totalCol >= 0) {
      bloques.push({
        origenId: null,
        origen: null,
        turistas: totalCol,
        pernoctaciones: null,
        estadiaMedia: null,
        gasto: null,
      })
    }
    for (
      let columna = 0;
      columna < (filas[filaNombres] || []).length;
      columna++
    ) {
      const origen = origenDesdeNombre(filas[filaNombres][columna])
      if (!origen || !esNombreOrigen(filas[filaNombres][columna])) continue
      bloques.push({
        origenId: origen.id,
        origen: origen.nombre,
        turistas: columna,
        pernoctaciones: null,
        estadiaMedia: null,
        gasto: null,
      })
    }
  }

  const series = []
  let anio =
    anioDesdeEtiqueta(filas[0]?.[0]) || anioDesdeEtiqueta(filas[1]?.[0])
  for (const fila of filas) {
    const etiqueta = textoCelda(fila?.[0])
    if (esFilaPie(etiqueta)) break
    const clave = claveCelda(etiqueta)
    if (clave.startsWith('acumulado')) continue
    const anioFila = anioDesdeEtiqueta(etiqueta)
    if (anioFila && clave.startsWith('ano')) {
      anio = anioFila
      continue
    }
    const fechaCelda = fechaDesdeCelda(fila?.[0])
    const mes = mesDesdeEtiqueta(etiqueta)
    const fecha =
      fechaCelda || (mes && anio ? fechaMensual(anio, mes.mes) : null)
    if (!fecha) continue
    for (const bloque of bloques) {
      const turistas = miles
        ? milesAUnidades(fila[bloque.turistas])
        : enteroTurismo(fila[bloque.turistas])
      series.push({
        fecha,
        tipo,
        pasoId,
        paso,
        origenId: bloque.origenId,
        origen: bloque.origen,
        turistas,
        pernoctaciones:
          bloque.pernoctaciones == null
            ? null
            : miles
              ? milesAUnidades(fila[bloque.pernoctaciones])
              : enteroTurismo(fila[bloque.pernoctaciones]),
        gasto: bloque.gasto == null ? null : milesAUnidades(fila[bloque.gasto]),
        estadiaMedia:
          bloque.estadiaMedia == null
            ? null
            : redondear(numeroTurismo(fila[bloque.estadiaMedia]), 2),
      })
    }
  }
  return series
}

export function parsearPaisHistoricoEti(buffer, tipo) {
  const libro = leerLibro(buffer)
  const filas = filasDeHoja(libro, libro.SheetNames[0])
  return parsearTablaOrigen(filas, {
    tipo,
    pasoId: 'total-vias',
    paso: 'Total de vías',
    miles: true,
  })
}

export function parsearGastosMensualEti(buffer) {
  const libro = leerLibro(buffer)
  const receptivoNombre =
    libro.SheetNames.find(nombre => claveCelda(nombre) === 'receptivo') ||
    libro.SheetNames[0]
  const emisivoNombre =
    libro.SheetNames.find(nombre => claveCelda(nombre) === 'emisivo') ||
    libro.SheetNames[1]
  return [
    ...parsearTablaOrigen(filasDeHoja(libro, receptivoNombre), {
      tipo: 'receptivo',
      pasoId: 'total-pasos-eti',
      paso: 'Total de pasos ETI',
      miles: true,
    }),
    ...parsearTablaOrigen(filasDeHoja(libro, emisivoNombre), {
      tipo: 'emisivo',
      pasoId: 'total-pasos-eti',
      paso: 'Total de pasos ETI',
      miles: true,
    }),
  ]
}

export function parsearEzeizaMensualEti(buffer) {
  const libro = leerLibro(buffer)
  const receptivo = libro.SheetNames.find(nombre =>
    claveCelda(nombre).includes('receptivo serie 4'),
  )
  const emisivo = libro.SheetNames.find(nombre =>
    claveCelda(nombre).includes('emisivo serie 1'),
  )
  if (!receptivo || !emisivo) {
    throw new Error('Ezeiza monthly workbook is missing origin sheets')
  }
  return [
    ...parsearTablaOrigen(filasDeHoja(libro, receptivo), {
      tipo: 'receptivo',
      pasoId: 'ezeiza-aeroparque',
      paso: 'Ezeiza y Aeroparque',
      miles: true,
    }),
    ...parsearTablaOrigen(filasDeHoja(libro, emisivo), {
      tipo: 'emisivo',
      pasoId: 'ezeiza-aeroparque',
      paso: 'Ezeiza y Aeroparque',
      miles: true,
    }),
  ]
}

export function parsearViaAereaEti(buffer) {
  const libro = leerLibro(buffer)
  const series = []
  for (const nombre of libro.SheetNames) {
    const tipo = claveCelda(nombre).includes('emisivo')
      ? 'emisivo'
      : 'receptivo'
    const filas = filasDeHoja(libro, nombre)
    for (const fila of filas) {
      const fecha = fechaDesdeCelda(fila?.[0])
      if (!fecha) continue
      series.push({
        fecha,
        tipo,
        pasoId: 'via-aerea',
        paso: 'Vía aérea',
        origenId: null,
        origen: null,
        turistas: milesAUnidades(fila[1]),
        pernoctaciones: null,
        gasto: null,
        estadiaMedia: null,
      })
    }
  }
  return series
}
