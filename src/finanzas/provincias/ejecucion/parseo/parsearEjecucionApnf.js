import * as XLSX from 'xlsx'
import {
  PROVINCIAS,
  normalizarNombre,
  resolverProvinciaId,
} from '@/finanzas/provincias/provincias.js'

export const CAMPOS_FISCALES = [
  'ingresosTotales',
  'ingresosCorrientes',
  'ingresosTributarios',
  'ingresosTributariosPropios',
  'coparticipacion',
  'transferenciasCorrientes',
  'gastosTotales',
  'gastosCorrientes',
  'gastoPersonal',
  'gastoCapital',
  'resultadoEconomico',
  'resultadoPrimario',
  'resultadoFinanciero',
]

const CAMPOS_CLAVE = [
  'ingresosTotales',
  'ingresosCorrientes',
  'gastosTotales',
  'resultadoFinanciero',
]

export function camposFiscalesVacios() {
  return Object.fromEntries(CAMPOS_FISCALES.map(campo => [campo, null]))
}

export function parsearNumero(valor) {
  if (valor === null || valor === undefined || valor === '') return null
  if (typeof valor === 'number' && Number.isFinite(valor)) {
    return Math.round(valor * 10000) / 10000
  }

  let s = String(valor).trim().replace(/\s/g, '')
  if (
    !s ||
    s === '-' ||
    s.toLowerCase() === 'n/d' ||
    s.toLowerCase() === 'nd'
  ) {
    return null
  }

  if (s.includes(',') && s.includes('.')) {
    s = s.replace(/\./g, '').replace(',', '.')
  } else if (s.includes(',')) {
    s = s.replace(',', '.')
  }

  const n = Number.parseFloat(s)
  return Number.isFinite(n) ? Math.round(n * 10000) / 10000 : null
}

function conceptoNormalizado(texto) {
  return normalizarNombre(String(texto || '').replace(/\n/g, ' '))
}

export function clasificarConcepto(texto, seccion) {
  const clave = conceptoNormalizado(texto)
  if (!clave) return null

  if (clave.includes('ingresos corrientes') && !clave.includes('gastos')) {
    return { campo: 'ingresosCorrientes', seccion: 'ingresos' }
  }
  if (
    clave.includes('gastos corrientes') &&
    !clave.includes('transferencias')
  ) {
    return { campo: 'gastosCorrientes', seccion: 'gastos' }
  }
  if (
    clave.includes('tributarios') &&
    !clave.includes('origen') &&
    !clave.includes('no tributarios')
  ) {
    return { campo: 'ingresosTributarios', seccion }
  }
  if (clave.includes('origen provincial')) {
    return { campo: 'ingresosTributariosPropios', seccion }
  }
  if (
    clave.includes('origen nacional') &&
    !clave.includes('otros de origen nacional')
  ) {
    return { campo: 'coparticipacion', seccion }
  }
  if (clave.includes('transferencias corrientes')) {
    if (seccion === 'ingresos') {
      return { campo: 'transferenciasCorrientes', seccion }
    }
    return { campo: null, seccion }
  }
  if (clave === 'personal' || clave.endsWith(' personal')) {
    return { campo: 'gastoPersonal', seccion }
  }
  if (clave.includes('resultado economico')) {
    return { campo: 'resultadoEconomico', seccion }
  }
  if (clave.includes('ingresos totales')) {
    return { campo: 'ingresosTotales', seccion }
  }
  if (clave.includes('gastos totales') && !clave.includes('primarios')) {
    return { campo: 'gastosTotales', seccion }
  }
  if (clave.includes('gastos de capital')) {
    return { campo: 'gastoCapital', seccion }
  }
  if (clave.includes('resultado financiero') && !clave.includes('previo')) {
    return { campo: 'resultadoFinanciero', seccion }
  }
  if (clave.includes('resultado primario')) {
    return { campo: 'resultadoPrimario', seccion }
  }

  return { campo: null, seccion }
}

function provinciaSinDatos(valores) {
  return CAMPOS_CLAVE.every(campo => {
    const valor = valores[campo]
    return valor === null || valor === 0
  })
}

function aplicarCampos(destino, origen) {
  for (const campo of CAMPOS_FISCALES) {
    destino[campo] = origen[campo]
  }
  if (provinciaSinDatos(destino)) {
    Object.assign(destino, camposFiscalesVacios())
  }
  return destino
}

function hojaAFilas(hoja) {
  return XLSX.utils.sheet_to_json(hoja, {
    header: 1,
    defval: null,
    raw: true,
  })
}

function esEncabezadoConcepto(celda) {
  return conceptoNormalizado(celda) === 'concepto'
}

function esTablaMiles(filas, indiceConcepto) {
  const desde = Math.max(0, indiceConcepto - 8)
  for (let i = desde; i < indiceConcepto; i++) {
    const texto = conceptoNormalizado((filas[i] || [])[0])
    if (texto.includes('miles de pesos')) return true
  }
  return false
}

function detectarTrimestreYAnio(filas) {
  const texto = filas
    .slice(0, 10)
    .map(fila => (fila || []).map(celda => String(celda || '')).join(' '))
    .join(' ')
    .toLowerCase()
    .replace(/\s+/g, ' ')

  const anioMatch = texto.match(/\b(20\d{2})\b/)
  const anio = anioMatch ? Number.parseInt(anioMatch[1], 10) : null

  let trimestre = null
  if (/\biv\b/.test(texto) || texto.includes('cuarto trimestre')) trimestre = 4
  else if (/\biii\b/.test(texto) || texto.includes('tercer trimestre'))
    trimestre = 3
  else if (/\bii\b/.test(texto) || texto.includes('segundo trimestre'))
    trimestre = 2
  else if (/\bi\b/.test(texto) || texto.includes('primer trimestre'))
    trimestre = 1

  return { anio, trimestre }
}

function parsearTablaPorJurisdiccion(filas) {
  let indiceEncabezado = -1
  for (let i = 0; i < filas.length; i++) {
    if (esEncabezadoConcepto((filas[i] || [])[0])) {
      if (esTablaMiles(filas, i)) continue
      indiceEncabezado = i
      break
    }
  }

  if (indiceEncabezado < 0) {
    throw new Error('APNF workbook is missing the Concepto header row')
  }

  const encabezado = filas[indiceEncabezado] || []
  const columnas = []
  for (let col = 1; col < encabezado.length; col++) {
    const id = resolverProvinciaId(encabezado[col])
    if (id) columnas.push({ col, id })
  }

  if (columnas.length < 20) {
    throw new Error(
      `APNF workbook mapped only ${columnas.length} province columns`,
    )
  }

  const porProvincia = Object.fromEntries(
    PROVINCIAS.map(provincia => [provincia.id, camposFiscalesVacios()]),
  )

  let seccion = null
  for (let i = indiceEncabezado + 1; i < filas.length; i++) {
    const fila = filas[i] || []
    if (esEncabezadoConcepto(fila[0])) break

    const clasificado = clasificarConcepto(fila[0], seccion)
    if (!clasificado) continue
    seccion = clasificado.seccion
    if (!clasificado.campo) continue

    for (const { col, id } of columnas) {
      if (porProvincia[id][clasificado.campo] !== null) continue
      porProvincia[id][clasificado.campo] = parsearNumero(fila[col])
    }
  }

  for (const provincia of PROVINCIAS) {
    aplicarCampos(porProvincia[provincia.id], porProvincia[provincia.id])
  }

  return porProvincia
}

export function parsearLibroTrimestralApnf(buffer, opciones = {}) {
  const libro = XLSX.read(buffer, { type: 'buffer', cellDates: true })
  const hoja = libro.Sheets[libro.SheetNames[0]]
  if (!hoja) throw new Error('APNF quarterly workbook has no sheets')

  const filas = hojaAFilas(hoja)
  const detectado = detectarTrimestreYAnio(filas)

  return {
    anio: opciones.anio ?? detectado.anio,
    trimestre: opciones.trimestre ?? detectado.trimestre,
    provincias: parsearTablaPorJurisdiccion(filas),
  }
}

function parsearHojaSerieProvincia(filas) {
  let indiceEncabezado = -1
  for (let i = 0; i < filas.length; i++) {
    if (esEncabezadoConcepto((filas[i] || [])[0])) {
      indiceEncabezado = i
      break
    }
  }

  if (indiceEncabezado < 0) return null

  const encabezado = filas[indiceEncabezado] || []
  const columnasAnio = []
  for (let col = 1; col < encabezado.length; col++) {
    const anio = Number.parseInt(encabezado[col], 10)
    if (Number.isFinite(anio) && anio >= 2000 && anio <= 2100) {
      columnasAnio.push({ col, anio })
    }
  }

  const porAnio = {}
  for (const { anio } of columnasAnio) {
    porAnio[anio] = camposFiscalesVacios()
  }

  let seccion = null
  for (let i = indiceEncabezado + 1; i < filas.length; i++) {
    const fila = filas[i] || []
    const clasificado = clasificarConcepto(fila[0], seccion)
    if (!clasificado) continue
    seccion = clasificado.seccion
    if (!clasificado.campo) continue

    for (const { col, anio } of columnasAnio) {
      if (porAnio[anio][clasificado.campo] !== null) continue
      porAnio[anio][clasificado.campo] = parsearNumero(fila[col])
    }
  }

  for (const anio of Object.keys(porAnio)) {
    aplicarCampos(porAnio[anio], porAnio[anio])
  }

  return porAnio
}

export function parsearLibroSerieAnualApnf(buffer) {
  const libro = XLSX.read(buffer, { type: 'buffer', cellDates: true })
  const porAnio = {}

  for (const nombreHoja of libro.SheetNames) {
    if (normalizarNombre(nombreHoja) === 'consolidado') continue

    const id = resolverProvinciaId(nombreHoja)
    if (!id) continue

    const filas = hojaAFilas(libro.Sheets[nombreHoja])
    const serie = parsearHojaSerieProvincia(filas)
    if (!serie) continue

    for (const [anio, valores] of Object.entries(serie)) {
      const anioNum = Number.parseInt(anio, 10)
      if (!porAnio[anioNum]) {
        porAnio[anioNum] = {
          anio: anioNum,
          trimestre: 4,
          provincias: Object.fromEntries(
            PROVINCIAS.map(provincia => [provincia.id, camposFiscalesVacios()]),
          ),
        }
      }
      porAnio[anioNum].provincias[id] = valores
    }
  }

  const anios = Object.keys(porAnio)
    .map(anio => Number.parseInt(anio, 10))
    .sort((a, b) => a - b)

  if (!anios.length) {
    throw new Error('APNF annual series workbook produced no years')
  }

  return { anios, porAnio }
}

export function materializarProvincias(valoresPorId) {
  return PROVINCIAS.map(provincia => ({
    id: provincia.id,
    nombre: provincia.nombre,
    ...((valoresPorId && valoresPorId[provincia.id]) || camposFiscalesVacios()),
  }))
}
