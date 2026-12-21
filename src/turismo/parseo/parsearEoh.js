import * as XLSX from 'xlsx'
import { clasificarHojaEoh } from '@/turismo/destinos.js'
import { extraerZip } from '@/turismo/parseo/zip.js'
import {
  anioDesdeEtiqueta,
  claveCelda,
  enteroTurismo,
  esFilaPie,
  fechaMensual,
  mesDesdeEtiqueta,
  numeroTurismo,
  redondear,
  textoCelda,
} from '@/turismo/parseo/valores.js'

export function leerLibroTurismo(buffer) {
  return XLSX.read(buffer, { type: 'buffer', cellDates: false })
}

function filasDeHoja(libro, nombre) {
  return XLSX.utils.sheet_to_json(libro.Sheets[nombre], {
    header: 1,
    raw: true,
    defval: null,
  })
}

function columnasMes(filas) {
  for (let i = 0; i < Math.min(filas.length, 8); i++) {
    const columnas = []
    for (let columna = 0; columna < (filas[i] || []).length; columna++) {
      const mes = mesDesdeEtiqueta(filas[i][columna])
      if (!mes) continue
      const siguiente = textoCelda(filas[i][columna + 1])
      columnas.push({
        columna,
        mes: mes.mes,
        provisorio: mes.provisorio || siguiente === '*',
      })
    }
    if (columnas.length >= 1) return columnas
  }
  return []
}

function anioDeHoja(filas) {
  for (let i = 0; i < Math.min(filas.length, 6); i++) {
    for (const celda of filas[i] || []) {
      const anio = anioDesdeEtiqueta(celda)
      if (anio) return anio
    }
  }
  return null
}

function etiquetaFila(fila) {
  return [fila?.[0], fila?.[1], fila?.[2]]
    .map(textoCelda)
    .filter(Boolean)
    .join(' ')
}

function esTotal(fila) {
  const claves = [fila?.[0], fila?.[1], fila?.[2]].map(claveCelda)
  return claves.includes('total') || claveCelda(fila?.[0]) === 'total'
}

function valoresMes(fila, columnas, { entero = true } = {}) {
  const valores = {}
  for (const item of columnas) {
    const bruto = fila?.[item.columna]
    valores[item.mes] = entero ? enteroTurismo(bruto) : numeroTurismo(bruto)
  }
  return valores
}

function parsearHojaOyd(filas, hoja) {
  const clasificada = clasificarHojaEoh(hoja, textoCelda(filas[1]?.[0]))
  if (!clasificada || clasificada.tipo === 'indice') return null
  const anio = anioDeHoja(filas)
  const columnas = columnasMes(filas)
  if (!anio || !columnas.length) {
    throw new Error(`Missing EOH occupancy headers in sheet ${hoja}`)
  }

  const metricas = {
    ocupacionHabitaciones: null,
    ocupacionPlazas: null,
    viajeros: null,
    estadiaMedia: null,
  }

  for (let i = 0; i < filas.length; i++) {
    const etiqueta = claveCelda(etiquetaFila(filas[i]))
    if (esFilaPie(filas[i]?.[0])) break
    const siguiente = filas[i + 1]
    if (
      etiqueta.includes('porcentaje de ocupacion de las habitaciones') ||
      etiqueta.includes('ocupacion de habitaciones')
    ) {
      metricas.ocupacionHabitaciones = valoresMes(
        esTotal(siguiente) ? siguiente : filas[i],
        columnas,
        { entero: false },
      )
    }
    if (
      etiqueta.includes('porcentaje de ocupacion de plazas') ||
      etiqueta.includes('ocupacion de plazas')
    ) {
      metricas.ocupacionPlazas = valoresMes(
        esTotal(siguiente) ? siguiente : filas[i],
        columnas,
        { entero: false },
      )
    }
    if (etiqueta === 'viajeros' || etiqueta.startsWith('viajeros')) {
      metricas.viajeros = valoresMes(
        esTotal(siguiente) ? siguiente : filas[i],
        columnas,
      )
    }
    if (
      etiqueta.includes('estadia promedio') ||
      etiqueta.includes('estadia media')
    ) {
      metricas.estadiaMedia = valoresMes(
        esTotal(siguiente) ? siguiente : filas[i],
        columnas,
        { entero: false },
      )
    }
  }

  return {
    ...clasificada,
    hoja,
    anio,
    meses: columnas,
    metricas,
  }
}

function parsearHojaDemanda(filas, hoja) {
  const clasificada = clasificarHojaEoh(hoja, textoCelda(filas[1]?.[0]))
  if (!clasificada || clasificada.tipo === 'indice') return null
  const anio = anioDeHoja(filas)
  const columnas = columnasMes(filas)
  if (!anio || !columnas.length) {
    throw new Error(`Missing EOH demand headers in sheet ${hoja}`)
  }

  const metricas = {
    pernoctaciones: null,
    pernoctacionesResidentes: null,
    pernoctacionesNoResidentes: null,
    viajeros: null,
    viajerosResidentes: null,
    viajerosNoResidentes: null,
    estadiaMedia: null,
  }

  let bloque = null
  for (let i = 0; i < filas.length; i++) {
    const fila = filas[i] || []
    const clave = claveCelda(fila[0])
    if (esFilaPie(fila[0])) break
    if (clave.startsWith('pernoctacion')) {
      bloque = 'pernoctaciones'
      metricas.pernoctaciones = valoresMes(fila, columnas)
      continue
    }
    if (clave.startsWith('viajero')) {
      bloque = 'viajeros'
      metricas.viajeros = valoresMes(fila, columnas)
      continue
    }
    if (clave.includes('estadia')) {
      bloque = 'estadia'
      metricas.estadiaMedia = valoresMes(fila, columnas, { entero: false })
      continue
    }
    if (clave === 'residentes' && bloque === 'pernoctaciones') {
      metricas.pernoctacionesResidentes = valoresMes(fila, columnas)
    }
    if (clave === 'no residentes' && bloque === 'pernoctaciones') {
      metricas.pernoctacionesNoResidentes = valoresMes(fila, columnas)
    }
    if (clave === 'residentes' && bloque === 'viajeros') {
      metricas.viajerosResidentes = valoresMes(fila, columnas)
    }
    if (clave === 'no residentes' && bloque === 'viajeros') {
      metricas.viajerosNoResidentes = valoresMes(fila, columnas)
    }
  }

  return {
    ...clasificada,
    hoja,
    anio,
    meses: columnas,
    metricas,
  }
}

function hojasDatos(libro) {
  return libro.SheetNames.filter(nombre => {
    const clave = claveCelda(nombre)
    return clave !== 'indice'
  })
}

export function parsearLibroOydEoh(buffer) {
  const libro = leerLibroTurismo(buffer)
  return hojasDatos(libro)
    .map(hoja => parsearHojaOyd(filasDeHoja(libro, hoja), hoja))
    .filter(Boolean)
}

export function parsearLibroDemandaEoh(buffer) {
  const libro = leerLibroTurismo(buffer)
  return hojasDatos(libro)
    .map(hoja => parsearHojaDemanda(filasDeHoja(libro, hoja), hoja))
    .filter(Boolean)
}

function nombreArchivo(nombre) {
  return String(nombre || '')
    .split('/')
    .pop()
    .toLowerCase()
}

export function parsearZipEoh(buffer) {
  const archivos = extraerZip(buffer)
  const demanda = archivos.find(item =>
    /demanda/.test(nombreArchivo(item.nombre)),
  )
  const oyd = archivos.find(item =>
    /oyd|ofyde|oferta/.test(nombreArchivo(item.nombre)),
  )
  if (!demanda || !oyd) {
    throw new Error('EOH zip is missing demand or occupancy workbooks')
  }
  return {
    demanda: parsearLibroDemandaEoh(demanda.buffer),
    oyd: parsearLibroOydEoh(oyd.buffer),
  }
}

export function filasMensualesEoh(parseado) {
  const porClave = new Map()

  function asegurar(hoja, mesInfo) {
    const fecha = fechaMensual(hoja.anio, mesInfo.mes)
    const clave = `${hoja.tipo}|${hoja.id}|${fecha}`
    if (!porClave.has(clave)) {
      porClave.set(clave, {
        fecha,
        tipo: hoja.tipo,
        id: hoja.id,
        nombre: hoja.nombre,
        provinciaId: hoja.provinciaId || null,
        regionId: hoja.regionId || (hoja.tipo === 'region' ? hoja.id : null),
        provincias: hoja.provincias || null,
        viajeros: null,
        viajerosResidentes: null,
        viajerosNoResidentes: null,
        pernoctaciones: null,
        pernoctacionesResidentes: null,
        pernoctacionesNoResidentes: null,
        ocupacionHabitaciones: null,
        ocupacionPlazas: null,
        estadiaMedia: null,
        provisorio: Boolean(mesInfo.provisorio),
      })
    }
    const fila = porClave.get(clave)
    if (mesInfo.provisorio) fila.provisorio = true
    return fila
  }

  for (const hoja of parseado.demanda) {
    for (const mesInfo of hoja.meses) {
      const fila = asegurar(hoja, mesInfo)
      const mes = mesInfo.mes
      fila.viajeros = hoja.metricas.viajeros?.[mes] ?? fila.viajeros
      fila.viajerosResidentes =
        hoja.metricas.viajerosResidentes?.[mes] ?? fila.viajerosResidentes
      fila.viajerosNoResidentes =
        hoja.metricas.viajerosNoResidentes?.[mes] ?? fila.viajerosNoResidentes
      fila.pernoctaciones =
        hoja.metricas.pernoctaciones?.[mes] ?? fila.pernoctaciones
      fila.pernoctacionesResidentes =
        hoja.metricas.pernoctacionesResidentes?.[mes] ??
        fila.pernoctacionesResidentes
      fila.pernoctacionesNoResidentes =
        hoja.metricas.pernoctacionesNoResidentes?.[mes] ??
        fila.pernoctacionesNoResidentes
      fila.estadiaMedia = redondear(
        hoja.metricas.estadiaMedia?.[mes] ?? fila.estadiaMedia,
        2,
      )
    }
  }

  for (const hoja of parseado.oyd) {
    for (const mesInfo of hoja.meses) {
      const fila = asegurar(hoja, mesInfo)
      const mes = mesInfo.mes
      if (fila.viajeros == null) {
        fila.viajeros = hoja.metricas.viajeros?.[mes] ?? null
      }
      fila.ocupacionHabitaciones = redondear(
        hoja.metricas.ocupacionHabitaciones?.[mes],
        2,
      )
      fila.ocupacionPlazas = redondear(hoja.metricas.ocupacionPlazas?.[mes], 2)
      if (fila.estadiaMedia == null) {
        fila.estadiaMedia = redondear(hoja.metricas.estadiaMedia?.[mes], 2)
      }
    }
  }

  return [...porClave.values()].sort((a, b) => {
    if (a.fecha !== b.fecha) return a.fecha < b.fecha ? -1 : 1
    if (a.tipo !== b.tipo) return a.tipo === 'total' ? -1 : 1
    return a.id.localeCompare(b.id, 'es')
  })
}
