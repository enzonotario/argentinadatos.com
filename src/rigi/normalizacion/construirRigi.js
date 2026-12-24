import { CLAVES_DATASET, CLAVES_EVALUACION } from '@/rigi/catalogo.js'
import {
  claveNormalizada,
  compararEs,
  parsearNumero,
  recortar,
  slugNombre,
} from '@/rigi/normalizacion/texto.js'

/**
 * Map sheet values by the machine-key header (row 0). Row 1 is the human
 * label and data starts at row 2. Short rows omit trailing cells.
 * @param {unknown} values
 * @param {string[]} clavesEsperadas
 * @returns {Record<string, string>[]}
 */
export function filasDesdeValores(values, clavesEsperadas) {
  if (!Array.isArray(values) || values.length < 3) {
    throw new Error('RIGI: la planilla no trajo encabezados y filas de datos')
  }

  const claves = (values[0] || []).map(celda => recortar(celda))
  if (!claves.length) {
    throw new Error('RIGI: la planilla no trajo claves de columna')
  }

  for (const clave of clavesEsperadas) {
    if (!claves.includes(clave)) {
      throw new Error(`RIGI: falta la columna ${clave}`)
    }
  }

  const filas = []
  for (const row of values.slice(2)) {
    const celdas = Array.isArray(row) ? row : []
    const fila = {}
    for (let i = 0; i < claves.length; i++) {
      if (!claves[i]) continue
      fila[claves[i]] = recortar(celdas[i])
    }
    filas.push(fila)
  }

  return filas
}

/**
 * @param {string} enlace
 * @param {string} nombre
 * @returns {string}
 */
export function idProyecto(enlace, nombre) {
  const match = String(enlace || '').match(/norma-(\d+)/)
  if (match) return match[1]
  return slugNombre(nombre) || 'sin-id'
}

/**
 * @param {Record<string, string>} fila
 * @returns {string}
 */
function claveDedup(fila) {
  const enlace = recortar(fila.enlace)
  if (enlace) return `enlace:${enlace}`
  return `nombre:${claveNormalizada(fila.nombre)}|${claveNormalizada(fila.empresa)}`
}

/**
 * @param {Record<string, string>} fila
 * @returns {string[]}
 */
function provinciasDeFila(fila) {
  const partes = [fila.provincia, ...String(fila.compartido || '').split(',')]
  return partes.map(recortar).filter(Boolean)
}

/**
 * @param {Record<string, string>} actual
 * @param {Record<string, string>} siguiente
 * @returns {Record<string, string>}
 */
function completarCampos(actual, siguiente) {
  const fusion = { ...actual }
  for (const [clave, valor] of Object.entries(siguiente)) {
    if (!recortar(fusion[clave]) && recortar(valor)) fusion[clave] = valor
  }
  return fusion
}

/**
 * @param {Record<string, string>[]} filas
 * @returns {Array<{
 *   id: string,
 *   nombre: string,
 *   empresa: string,
 *   provincias: string[],
 *   sector: string,
 *   inversion: number,
 *   empleos: number|null,
 *   descripcion: string,
 *   resolucion: string|null,
 *   impactoBalanzaComercial: string|null,
 * }>}
 */
export function construirProyectos(filas) {
  const grupos = new Map()

  for (const fila of filas) {
    if (!recortar(fila.nombre) && !recortar(fila.enlace)) continue
    const clave = claveDedup(fila)
    const previo = grupos.get(clave)
    if (!previo) {
      grupos.set(clave, {
        fila: { ...fila },
        provincias: new Set(provinciasDeFila(fila)),
      })
      continue
    }
    previo.fila = completarCampos(previo.fila, fila)
    for (const provincia of provinciasDeFila(fila)) {
      previo.provincias.add(provincia)
    }
  }

  const proyectos = []
  for (const { fila, provincias } of grupos.values()) {
    const inversion = parsearNumero(fila['inv-comprometida'])
    if (inversion == null) {
      throw new Error(
        `RIGI: inversión inválida en ${fila.nombre || fila.enlace || 'fila sin nombre'}`,
      )
    }

    const enlace = recortar(fila.enlace)
    const impacto = recortar(fila.impacto)

    proyectos.push({
      id: idProyecto(enlace, fila.nombre),
      nombre: recortar(fila.nombre),
      empresa: recortar(fila.empresa),
      provincias: [...provincias].sort(compararEs),
      sector: recortar(fila.sector),
      inversion,
      empleos: parsearNumero(fila['empleos-generados']),
      descripcion: recortar(fila.descripcion),
      resolucion: enlace || null,
      impactoBalanzaComercial: impacto || null,
    })
  }

  proyectos.sort((a, b) => {
    if (b.inversion !== a.inversion) return b.inversion - a.inversion
    return compararEs(a.nombre, b.nombre)
  })

  return proyectos
}

/**
 * @param {unknown} values
 * @returns {Record<string, string>[]}
 */
export function filasDataset(values) {
  return filasDesdeValores(values, CLAVES_DATASET)
}

/**
 * @param {unknown} values
 * @returns {{
 *   cantidad: number,
 *   inversion: number,
 *   empleos: number,
 *   sectores: {
 *     petroleoYGas: number,
 *     mineria: number,
 *     energiaElectrica: number,
 *     infraestructura: number,
 *     tecnologia: number,
 *     siderurgia: number,
 *   },
 * }}
 */
export function construirEvaluacion(values) {
  const filas = filasDesdeValores(values, CLAVES_EVALUACION)
  const fila = filas.find(item =>
    CLAVES_EVALUACION.some(clave => recortar(item[clave])),
  )
  if (!fila) {
    throw new Error('RIGI: la hoja de evaluación no trajo una fila de totales')
  }

  const leer = clave => {
    const numero = parsearNumero(fila[clave])
    if (numero == null) {
      throw new Error(`RIGI: evaluación sin valor numérico en ${clave}`)
    }
    return numero
  }

  return {
    cantidad: leer('cantidad'),
    inversion: leer('inversion'),
    empleos: leer('empleos'),
    sectores: {
      petroleoYGas: leer('petroleo'),
      mineria: leer('mineria'),
      energiaElectrica: leer('energia'),
      infraestructura: leer('infraestructura'),
      tecnologia: leer('tecnologia'),
      siderurgia: leer('siderurgia'),
    },
  }
}
