import * as XLSX from 'xlsx'
import { extraerZip } from '@/turismo/parseo/zip.js'
import { resolverAreaCuadro } from '@/eph/normalizacion/areas.js'
import { leerLibroEph } from '@/eph/parseo/hojas.js'
import { claveCelda, esNoDisponible, textoCelda } from '@/eph/parseo/valores.js'

const ALIAS_AGLOMERADO = {
  cordoba: 'Gran Córdoba',
  'ciudad bs as': 'Ciudad Autónoma de Buenos Aires',
  partidos: 'Partidos del Gran Buenos Aires',
  catamarca: 'Gran Catamarca',
  mendoza: 'Gran Mendoza',
  'la plata': 'Gran La Plata',
  parana: 'Gran Paraná',
  resistencia: 'Gran Resistencia',
  rosario: 'Gran Rosario',
  'santa fe': 'Gran Santa Fe',
  'san juan': 'Gran San Juan',
  'san luis': 'Gran San Luis',
  tucuman: 'Gran Tucumán - Tafí Viejo',
  jujuy: 'Jujuy - Palpalá',
  neuquen: 'Neuquén - Plottier',
  'santiago del estero': 'Santiago del Estero - La Banda',
  'ushuaia rio grande': 'Ushuaia - Río Grande',
}

export function numeroIngreso(valor) {
  if (valor == null || valor === '') return null
  if (typeof valor === 'number' && Number.isFinite(valor)) return valor
  if (esNoDisponible(valor)) return null

  const limpio = textoCelda(valor)
    .replace(/\(\d+\)/g, '')
    .replace(/\*/g, '')
    .replace(/\s/g, '')
  if (!limpio || esNoDisponible(limpio)) return null

  const normalizado = limpio.includes(',')
    ? limpio.replace(/\./g, '').replace(',', '.')
    : limpio
  const numero = Number.parseFloat(normalizado)
  return Number.isFinite(numero) ? numero : null
}

export function periodoDesdeTexto(texto) {
  const clave = claveCelda(texto)
  if (!clave) return null

  const hoja = clave.match(
    /([1-4])\s*(?:er|do|to)?\s*trimestre(?:\s+de)?\s+(\d{4})/,
  )
  if (hoja) {
    return armarPeriodo(Number(hoja[2]), Number(hoja[1]))
  }

  const corto = clave.match(/^([1-4])(?:\s|$)/)
  if (corto) return { trimestre: Number(corto[1]) }

  const archivo = String(texto || '').match(/(\d)t(\d{2})/i)
  if (archivo) {
    return armarPeriodo(2000 + Number(archivo[2]), Number(archivo[1]))
  }

  return null
}

function armarPeriodo(anio, trimestre) {
  if (!Number.isInteger(anio) || trimestre < 1 || trimestre > 4) return null
  return { anio, trimestre, periodo: `${anio}-T${trimestre}` }
}

function hojaComoFilas(hoja) {
  return XLSX.utils.sheet_to_json(hoja, {
    header: 1,
    raw: true,
    defval: null,
  })
}

function hojaPorTitulo(libro, predicado) {
  for (const nombre of libro.SheetNames) {
    const filas = hojaComoFilas(libro.Sheets[nombre])
    const titulo = textoCelda(filas[0]?.[0] || filas[1]?.[0] || nombre)
    if (predicado(nombre, titulo, filas)) {
      return { nombre, filas, titulo }
    }
  }
  return null
}

function columnasDecil(filas) {
  let desde = null
  let hasta = null
  let participacion = null
  let medio = null

  for (const fila of filas.slice(0, 8)) {
    ;(fila || []).forEach((celda, indice) => {
      const clave = claveCelda(celda)
      if (!clave) return
      if (clave === 'desde') desde = indice
      if (clave === 'hasta') hasta = indice
      if (clave.includes('porcentaje del ingreso')) participacion = indice
      if (clave.includes('ingreso medio por decil')) medio = indice
    })
  }

  if (desde == null || hasta == null || participacion == null) {
    throw new Error('Income decile sheet is missing scale or share columns')
  }
  if (medio == null) {
    throw new Error('Income decile sheet is missing mean income column')
  }

  return { desde, hasta, participacion, medio }
}

function esFilaDecil(fila) {
  const decil = Number(fila?.[0])
  return Number.isInteger(decil) && decil >= 1 && decil <= 10
}

function esFilaTotalPerCapita(fila) {
  const clave = claveCelda(fila?.[0])
  return (
    clave.startsWith('poblacion total') ||
    clave.startsWith('poblacion con y sin ingresos')
  )
}

function esFilaTotalIndividual(fila) {
  return claveCelda(fila?.[0]).startsWith('poblacion con ingresos')
}

export function parsearHojaDeciles(filas, tipo, periodo) {
  const columnas = columnasDecil(filas)
  const deciles = []
  let ingresoMedio = null

  for (const fila of filas) {
    if (esFilaDecil(fila)) {
      deciles.push({
        periodo: periodo.periodo,
        anio: periodo.anio,
        trimestre: periodo.trimestre,
        tipo,
        decil: Number(fila[0]),
        ingresoMedio: numeroIngreso(fila[columnas.medio]),
        participacion: numeroIngreso(fila[columnas.participacion]),
        limiteInferior: numeroIngreso(fila[columnas.desde]),
        limiteSuperior: numeroIngreso(fila[columnas.hasta]),
      })
      continue
    }

    const esTotal =
      tipo === 'individual'
        ? esFilaTotalIndividual(fila)
        : esFilaTotalPerCapita(fila)
    if (esTotal && ingresoMedio == null) {
      ingresoMedio = numeroIngreso(fila[columnas.medio])
    }
  }

  if (deciles.length !== 10) {
    throw new Error(
      `Income sheet ${periodo.periodo} ${tipo} produced ${deciles.length} deciles`,
    )
  }

  return { deciles, ingresoMedio }
}

export function parsearLibroDeciles(buffer, tipo) {
  const libro = leerLibroEph(buffer)
  const deciles = []
  const totales = []

  for (const nombre of libro.SheetNames) {
    const periodo = periodoDesdeTexto(nombre)
    if (!periodo?.anio) continue
    const parseado = parsearHojaDeciles(
      hojaComoFilas(libro.Sheets[nombre]),
      tipo,
      periodo,
    )
    deciles.push(...parseado.deciles)
    totales.push({
      periodo: periodo.periodo,
      anio: periodo.anio,
      trimestre: periodo.trimestre,
      tipo,
      ingresoMedio: parseado.ingresoMedio,
    })
  }

  if (!deciles.length) {
    throw new Error(`Income workbook produced no ${tipo} rows`)
  }
  return { deciles, totales }
}

export function parsearSerieGini(buffer) {
  const libro = leerLibroEph(buffer)
  const filas = hojaComoFilas(libro.Sheets[libro.SheetNames[0]])
  const porPeriodo = new Map()
  let anio = null

  for (const fila of filas) {
    const posibleAnio = Number(fila?.[0])
    if (Number.isInteger(posibleAnio) && posibleAnio >= 1990) {
      anio = posibleAnio
    }
    const trimestre = periodoDesdeTexto(fila?.[1])?.trimestre
    const gini = numeroIngreso(fila?.[2])
    if (!anio || !trimestre || gini == null) continue
    if (anio < 2016 || (anio === 2016 && trimestre < 2)) continue
    const periodo = `${anio}-T${trimestre}`
    porPeriodo.set(periodo, {
      periodo,
      anio,
      trimestre,
      gini: Math.round(gini * 1000) / 1000,
    })
  }

  if (!porPeriodo.size) {
    throw new Error('Gini workbook produced no quarterly rows')
  }
  return porPeriodo
}

function columnasPeriodoAncho(filaAnio, filaTrimestre) {
  const columnas = []
  let anio = null
  const ancho = Math.max(filaAnio.length, filaTrimestre.length)
  for (let i = 0; i < ancho; i++) {
    const hallado = Number(filaAnio[i])
    if (Number.isInteger(hallado) && hallado >= 1990) anio = hallado
    const trimestre = periodoDesdeTexto(filaTrimestre[i])?.trimestre
    if (!anio || !trimestre) continue
    columnas.push({
      indice: i,
      anio,
      trimestre,
      periodo: `${anio}-T${trimestre}`,
    })
  }
  return columnas
}

function encabezadosAnchos(filas, indiceValor) {
  let filaAnio = null
  let filaTrimestre = null
  for (let i = indiceValor - 1; i >= 0; i--) {
    const fila = filas[i] || []
    if (
      !filaTrimestre &&
      fila.some(celda => periodoDesdeTexto(celda)?.trimestre)
    ) {
      filaTrimestre = fila
      continue
    }
    if (
      filaTrimestre &&
      fila.some(
        celda => Number.isInteger(Number(celda)) && Number(celda) >= 1990,
      )
    ) {
      filaAnio = fila
      break
    }
  }
  if (!filaAnio || !filaTrimestre) return []
  return columnasPeriodoAncho(filaAnio, filaTrimestre)
}

function parsearBrechaLarga(filas) {
  const porPeriodo = new Map()
  let anio = null
  for (const fila of filas) {
    const posibleAnio = Number(fila?.[0])
    if (Number.isInteger(posibleAnio) && posibleAnio >= 1990) anio = posibleAnio
    const trimestre = periodoDesdeTexto(fila?.[1])?.trimestre
    if (!anio || !trimestre) continue
    const brecha = numeroIngreso(fila?.[4])
    if (brecha == null) continue
    porPeriodo.set(`${anio}-T${trimestre}`, {
      periodo: `${anio}-T${trimestre}`,
      anio,
      trimestre,
      brecha,
    })
  }
  return porPeriodo
}

function parsearBrechaAncha(filas) {
  const filaMediana = filas.find(fila =>
    claveCelda(fila?.[0]).includes('mediana decil 10'),
  )
  if (!filaMediana) return new Map()

  const porPeriodo = new Map()
  for (const columna of encabezadosAnchos(filas, filas.indexOf(filaMediana))) {
    const brecha = numeroIngreso(filaMediana[columna.indice])
    if (brecha == null) continue
    porPeriodo.set(columna.periodo, {
      periodo: columna.periodo,
      anio: columna.anio,
      trimestre: columna.trimestre,
      brecha,
    })
  }
  return porPeriodo
}

function parsearMedianaLarga(filas) {
  const porPeriodo = new Map()
  let anio = null
  const filaEncabezado = filas.findIndex(
    fila =>
      claveCelda(fila?.[0]) === 'periodo' &&
      (fila || []).some(celda =>
        claveCelda(celda).includes('50 de la mediana'),
      ),
  )
  if (filaEncabezado < 0) return porPeriodo
  const inicio = filaEncabezado + 1

  for (const fila of filas.slice(inicio)) {
    const posibleAnio = Number(fila?.[0])
    if (Number.isInteger(posibleAnio) && posibleAnio >= 1990) anio = posibleAnio
    const trimestre = periodoDesdeTexto(fila?.[1])?.trimestre
    const mitad = numeroIngreso(fila?.[2])
    if (!anio || !trimestre || mitad == null) continue
    porPeriodo.set(`${anio}-T${trimestre}`, {
      periodo: `${anio}-T${trimestre}`,
      anio,
      trimestre,
      ingresoMediano: Math.round(mitad * 2),
      gini: numeroIngreso(fila?.[6]),
    })
  }
  return porPeriodo
}

function parsearMedianaAncha(filas) {
  const filaMitad = [...filas].reverse().find(fila => {
    const clave = claveCelda(fila?.[0])
    return clave.includes('valor en') && clave.includes('50 de la mediana')
  })
  if (!filaMitad) return new Map()

  const porPeriodo = new Map()
  for (const columna of encabezadosAnchos(filas, filas.indexOf(filaMitad))) {
    const mitad = numeroIngreso(filaMitad[columna.indice])
    if (mitad == null) continue
    porPeriodo.set(columna.periodo, {
      periodo: columna.periodo,
      anio: columna.anio,
      trimestre: columna.trimestre,
      ingresoMediano: Math.round(mitad * 2),
      gini: null,
    })
  }
  return porPeriodo
}

export function parsearInformeIngresos(buffer) {
  const libro = leerLibroEph(buffer)
  const hojaBrecha = hojaPorTitulo(
    libro,
    (nombre, titulo) =>
      claveCelda(nombre).includes('cuadro 2 1') ||
      claveCelda(titulo).includes('brecha de ingresos'),
  )
  const hojaMediana = hojaPorTitulo(
    libro,
    (nombre, titulo) =>
      claveCelda(titulo).includes('50 de la mediana') ||
      claveCelda(nombre).includes('cuadro 2 2') ||
      claveCelda(nombre).includes('cuadro 2 4'),
  )

  let brechas = new Map()
  if (hojaBrecha) {
    brechas = parsearBrechaLarga(hojaBrecha.filas)
    if (!brechas.size) brechas = parsearBrechaAncha(hojaBrecha.filas)
  }

  let medianas = new Map()
  if (hojaMediana) {
    medianas = parsearMedianaLarga(hojaMediana.filas)
    if (!medianas.size) medianas = parsearMedianaAncha(hojaMediana.filas)
  }

  if (!brechas.size && !medianas.size) {
    throw new Error('Income report workbook produced no inequality rows')
  }

  return { brechas, medianas }
}

const ALIAS_COMPACTO = {
  bahiablancacerri: 'Bahía Blanca - Cerri',
  bahablancacerri: 'Bahía Blanca - Cerri',
  catamarca: 'Gran Catamarca',
  ciudadbsas: 'Ciudad Autónoma de Buenos Aires',
  comodororivadavia: 'Comodoro Rivadavia - Rada Tilly',
  concordia: 'Concordia',
  corrientes: 'Corrientes',
  cordoba: 'Gran Córdoba',
  crdoba: 'Gran Córdoba',
  formosa: 'Formosa',
  jujuy: 'Jujuy - Palpalá',
  laplata: 'Gran La Plata',
  larioja: 'La Rioja',
  mardelplata: 'Mar del Plata',
  mendoza: 'Gran Mendoza',
  neuquen: 'Neuquén - Plottier',
  neuqun: 'Neuquén - Plottier',
  parana: 'Gran Paraná',
  paran: 'Gran Paraná',
  partidos: 'Partidos del Gran Buenos Aires',
  posadas: 'Posadas',
  rawsontrelew: 'Rawson - Trelew',
  resistencia: 'Gran Resistencia',
  rosario: 'Gran Rosario',
  riocuarto: 'Río Cuarto',
  rocuarto: 'Río Cuarto',
  riogallegos: 'Río Gallegos',
  rogallegos: 'Río Gallegos',
  salta: 'Salta',
  sanjuan: 'Gran San Juan',
  sanluis: 'Gran San Luis',
  sannicolasvillaconstitucion: 'San Nicolás - Villa Constitución',
  sannicolsvillaconstitucin: 'San Nicolás - Villa Constitución',
  sannicolsvillaconstitucion: 'San Nicolás - Villa Constitución',
  santafe: 'Gran Santa Fe',
  santarosa: 'Santa Rosa - Toay',
  santiagodelestero: 'Santiago del Estero - La Banda',
  tucuman: 'Gran Tucumán - Tafí Viejo',
  tucumn: 'Gran Tucumán - Tafí Viejo',
  ushuaiariogrande: 'Ushuaia - Río Grande',
  ushuariogrande: 'Ushuaia - Río Grande',
  ushuaiarogrande: 'Ushuaia - Río Grande',
  viedmacarmendepatagones: 'Viedma - Carmen de Patagones',
}

function areaDesdeArchivoAglo(nombre) {
  const base = String(nombre || '')
    .split('/')
    .at(-1)
  const match = base.match(/^Ingresos_(.+)_\s*\dt\d{2}\.xls$/i)
  if (!match) return null
  const crudo = match[1].replace(/\s+/g, ' ').trim()
  const alias = ALIAS_AGLOMERADO[claveCelda(crudo)]
  const directo = resolverAreaCuadro(alias || crudo)
  if (directo) return directo

  const compacto = claveCelda(crudo).replace(/[^a-z0-9]+/g, '')
  const canonico = ALIAS_COMPACTO[compacto]
  return canonico ? resolverAreaCuadro(canonico) : null
}

export function parsearZipIngresosAglo(buffer, archivo) {
  const periodo = periodoDesdeTexto(archivo)
  if (!periodo?.anio) {
    throw new Error(`Invalid agglomerate income zip name: ${archivo}`)
  }

  const filas = []
  for (const entrada of extraerZip(buffer)) {
    if (!/\.xls$/i.test(entrada.nombre)) continue
    const area = areaDesdeArchivoAglo(entrada.nombre)
    if (!area) {
      throw new Error(`Unknown agglomerate income file: ${entrada.nombre}`)
    }
    const libro = leerLibroEph(entrada.buffer)
    const hoja =
      libro.SheetNames.find(nombre => claveCelda(nombre) === 'c29 b') ||
      libro.SheetNames.find(nombre => {
        const filasHoja = hojaComoFilas(libro.Sheets[nombre])
        return claveCelda(filasHoja[0]?.[0]).includes(
          'poblacion total segun ingreso per capita familiar',
        )
      })
    if (!hoja) {
      throw new Error(`Missing IPCF sheet in ${entrada.nombre}`)
    }
    const parseado = parsearHojaDeciles(
      hojaComoFilas(libro.Sheets[hoja]),
      'per-capita-familiar',
      periodo,
    )
    filas.push({
      periodo: periodo.periodo,
      anio: periodo.anio,
      trimestre: periodo.trimestre,
      area,
      ingresoMedio: parseado.ingresoMedio,
      gini: null,
    })
  }

  if (!filas.length) {
    throw new Error(`Agglomerate income zip ${archivo} produced no rows`)
  }
  return filas
}
