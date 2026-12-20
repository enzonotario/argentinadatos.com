import * as XLSX from 'xlsx'
import {
  CATEGORIA_IDS,
  CATEGORIA_NIVEL_IDS,
} from '@/censo/2022/educacion/catalogo.js'
import { filasGrupo25Mas } from '@/censo/2022/educacion/parseo/edades.js'
import { normalizarNombre } from '@/geo/normalizacion/nombres.js'

const HOJAS_IGNORADAS = new Set(['caratula', 'indice'])

const NIVELES_CON_COMPLETITUD = [
  { clave: 'primario', ids: ['primario-incompleto', 'primario-completo'] },
  { clave: 'egb', ids: ['egb-incompleto', 'egb-completo'] },
  {
    clave: 'secundario',
    ids: ['secundario-incompleto', 'secundario-completo'],
  },
  { clave: 'polimodal', ids: ['polimodal-incompleto', 'polimodal-completo'] },
  {
    clave: 'terciario no universitario',
    ids: ['terciario-incompleto', 'terciario-completo'],
  },
  {
    clave: 'universitario de grado',
    ids: ['universitario-incompleto', 'universitario-completo'],
  },
  { clave: 'posgrado', ids: ['posgrado-incompleto', 'posgrado-completo'] },
]

export function categoriasNivelVacias() {
  return Object.fromEntries(CATEGORIA_NIVEL_IDS.map(id => [id, 0]))
}

export function categoriasVacias() {
  return Object.fromEntries(CATEGORIA_IDS.map(id => [id, 0]))
}

export function parsearEnteroCenso(valor) {
  if (valor == null || valor === '') return 0
  if (typeof valor === 'number' && Number.isFinite(valor)) {
    return Math.round(valor)
  }

  const limpio = String(valor).trim()
  if (!limpio || limpio === '-' || limpio === '///' || limpio === '.') return 0

  const n = Number.parseInt(limpio.replace(/\./g, '').replace(/\s/g, ''), 10)
  return Number.isFinite(n) ? n : 0
}

export function nombreDepartamentoDesdeTitulo(titulo) {
  const texto = String(titulo || '').replace(/\u00a0/g, ' ')
  const comuna = texto.match(/,\s*(Comuna\s+\d+)\s*\./i)
  if (comuna) return comuna[1]

  const depto = texto.match(
    /,\s*(?:partido|departamento)\s+(.+?)\s*\.\s+(?:Total de )?[Pp]oblaci[oó]n/i,
  )
  return depto ? depto[1].trim() : null
}

function mapaColumnas(filas) {
  const filaNivel = filas.find(fila =>
    (fila || []).some(celda => normalizarNombre(celda) === 'sin instruccion'),
  )
  const indiceNivel = filas.indexOf(filaNivel)
  const filaCompletitud = filas[indiceNivel + 1] || []

  if (!filaNivel) {
    throw new Error('Education table is missing the Sin instrucción header')
  }

  const columnas = {}
  let nivelActual = null

  for (let i = 0; i < Math.max(filaNivel.length, filaCompletitud.length); i++) {
    const encabezado = normalizarNombre(filaNivel[i])
    if (encabezado) nivelActual = encabezado

    if (encabezado === 'sin instruccion') {
      columnas['sin-instruccion'] = i
      continue
    }

    if (encabezado === 'ignorado') {
      columnas['sin-dato'] = i
      continue
    }

    if (nivelActual === 'sin instruccion' || nivelActual === 'ignorado') {
      continue
    }

    const nivel = NIVELES_CON_COMPLETITUD.find(item =>
      nivelActual?.startsWith(item.clave),
    )
    if (!nivel) continue

    const completitud = normalizarNombre(filaCompletitud[i])
    if (completitud === 'incompleto') columnas[nivel.ids[0]] = i
    if (completitud === 'completo') columnas[nivel.ids[1]] = i
  }

  for (const id of CATEGORIA_NIVEL_IDS) {
    if (columnas[id] == null) {
      throw new Error(`Education table is missing column ${id}`)
    }
  }

  return columnas
}

function filaTotal(filas) {
  const fila = filas.find(item => normalizarNombre(item?.[0]) === 'total')
  if (!fila) throw new Error('Education table is missing the Total row')
  return fila
}

function columnaAsistio(filas) {
  for (const fila of filas.slice(0, 6)) {
    const indice = (fila || []).findIndex(celda =>
      normalizarNombre(celda).includes('poblacion de 5 anos y mas que asistio'),
    )
    if (indice >= 0) return indice
  }
  return 3
}

function categoriasDesdeFila(fila, columnas) {
  const categorias = categoriasNivelVacias()
  for (const id of CATEGORIA_NIVEL_IDS) {
    categorias[id] = parsearEnteroCenso(fila[columnas[id]])
  }
  return categorias
}

function totalCategoriasNivel(categorias) {
  return CATEGORIA_NIVEL_IDS.reduce((suma, id) => suma + categorias[id], 0)
}

function verificarAsistio(asistio, total) {
  // Tucumán Cuadro 3.24 publishes Secundario completo as 239.838, one below
  // the department tables and the level total. Category counts stay canonical.
  if (asistio && Math.abs(asistio - total) > 1) {
    throw new Error(
      `Education categories sum to ${total}, expected attended population ${asistio}`,
    )
  }
}

export function parsearHojaEducacion(filas) {
  const columnas = mapaColumnas(filas)
  const asistioColumna = columnaAsistio(filas)
  const totalFila = filaTotal(filas)
  const categorias = categoriasDesdeFila(totalFila, columnas)
  const total = totalCategoriasNivel(categorias)
  const asistio = parsearEnteroCenso(totalFila[asistioColumna])
  verificarAsistio(asistio, total)

  const categorias25 = categoriasNivelVacias()
  let asistio25 = 0
  for (const fila of filasGrupo25Mas(filas)) {
    const parcial = categoriasDesdeFila(fila, columnas)
    for (const id of CATEGORIA_NIVEL_IDS) {
      categorias25[id] += parcial[id]
    }
    asistio25 += parsearEnteroCenso(fila[asistioColumna])
  }
  const total25 = totalCategoriasNivel(categorias25)
  verificarAsistio(asistio25, total25)

  return {
    titulo: String(filas[1]?.[0] || filas[0]?.[0] || ''),
    total,
    asistio,
    categorias,
    veinticincoMas: {
      total: total25,
      asistio: asistio25,
      categorias: categorias25,
    },
  }
}

export function parsearLibroEducacion(buffer) {
  const libro = XLSX.read(buffer, { type: 'buffer' })
  const hojas = []

  for (const nombre of libro.SheetNames) {
    if (HOJAS_IGNORADAS.has(normalizarNombre(nombre))) continue

    const filas = XLSX.utils.sheet_to_json(libro.Sheets[nombre], {
      header: 1,
      raw: true,
      defval: null,
    })
    const parseada = parsearHojaEducacion(filas)
    hojas.push({
      hoja: nombre,
      ...parseada,
      departamento: nombreDepartamentoDesdeTitulo(parseada.titulo),
    })
  }

  const jurisdiccion = hojas.find(hoja => !hoja.departamento)
  const departamentos = hojas.filter(hoja => hoja.departamento)

  if (!jurisdiccion) {
    throw new Error(
      'Education workbook is missing the jurisdiction total sheet',
    )
  }

  return { jurisdiccion, departamentos }
}
