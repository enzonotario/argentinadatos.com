import * as XLSX from 'xlsx'
import {
  filaCeroACuatro,
  filasGrupo25Mas,
} from '@/censo/2022/educacion/parseo/edades.js'
import {
  parsearEnteroCenso,
  nombreDepartamentoDesdeTitulo,
} from '@/censo/2022/educacion/parseo/parsearCuadroEducacion.js'
import { normalizarNombre } from '@/geo/normalizacion/nombres.js'

const HOJAS_IGNORADAS = new Set(['caratula', 'indice'])

const NIVELES_ACTUALES = [
  {
    clave: 'jardin maternal',
    id: 'inicial',
  },
  {
    clave: 'sala de 4 o 5',
    id: 'inicial',
  },
  { clave: 'primario', id: 'primario' },
  { clave: 'secundario', id: 'secundario' },
  { clave: 'terciario no universitario', id: 'terciario' },
  { clave: 'universitario de grado', id: 'universitario' },
  { clave: 'posgrado', id: 'posgrado' },
]

export function nivelesActualesVacios() {
  return {
    inicial: 0,
    primario: 0,
    secundario: 0,
    terciario: 0,
    universitario: 0,
    posgrado: 0,
  }
}

function mapaColumnas(filas) {
  const filaNivel = filas.find(fila =>
    (fila || []).some(celda =>
      normalizarNombre(celda).includes('jardin maternal'),
    ),
  )
  if (!filaNivel) {
    throw new Error('Current-level table is missing the Jardín maternal header')
  }

  const columnas = { niveles: {} }
  for (let i = 0; i < filaNivel.length; i++) {
    const encabezado = normalizarNombre(filaNivel[i])
    const nivel = NIVELES_ACTUALES.find(item =>
      encabezado.startsWith(item.clave),
    )
    if (!nivel) continue
    if (!columnas.niveles[nivel.id]) columnas.niveles[nivel.id] = []
    columnas.niveles[nivel.id].push(i)
  }

  const filaPoblacion = filas.find(fila =>
    (fila || []).some(
      celda =>
        normalizarNombre(celda) === 'poblacion en viviendas particulares',
    ),
  )
  if (filaPoblacion) {
    columnas.poblacion = filaPoblacion.findIndex(
      celda =>
        normalizarNombre(celda) === 'poblacion en viviendas particulares',
    )
  }

  const filaAsiste = filas.find(fila =>
    (fila || []).some(celda =>
      normalizarNombre(celda).includes(
        'poblacion que asiste a algun establecimiento educativo',
      ),
    ),
  )
  if (filaAsiste) {
    columnas.asiste = filaAsiste.findIndex(celda =>
      normalizarNombre(celda).includes(
        'poblacion que asiste a algun establecimiento educativo',
      ),
    )
  }

  if (
    columnas.poblacion == null ||
    columnas.asiste == null ||
    !columnas.niveles.inicial ||
    !columnas.niveles.primario ||
    !columnas.niveles.secundario ||
    !columnas.niveles.terciario ||
    !columnas.niveles.universitario ||
    !columnas.niveles.posgrado
  ) {
    throw new Error('Current-level table is missing a required column')
  }

  return columnas
}

function filaTotal(filas) {
  const fila = filas.find(item => normalizarNombre(item?.[0]) === 'total')
  if (!fila) throw new Error('Current-level table is missing the Total row')
  return fila
}

function conteosFila(fila, columnas) {
  const niveles = nivelesActualesVacios()
  for (const [id, indices] of Object.entries(columnas.niveles)) {
    niveles[id] = indices.reduce(
      (suma, indice) => suma + parsearEnteroCenso(fila[indice]),
      0,
    )
  }
  return {
    poblacion: parsearEnteroCenso(fila[columnas.poblacion]),
    asiste: parsearEnteroCenso(fila[columnas.asiste]),
    niveles,
  }
}

function restarNiveles(total, menores) {
  const niveles = nivelesActualesVacios()
  for (const id of Object.keys(niveles)) {
    niveles[id] = total.niveles[id] - menores.niveles[id]
  }
  return niveles
}

function sumaNiveles(niveles) {
  return Object.values(niveles).reduce((suma, valor) => suma + valor, 0)
}

function verificarNiveles(asiste, niveles, etiqueta) {
  const suma = sumaNiveles(niveles)
  if (Math.abs(suma - asiste) > 1) {
    throw new Error(
      `Current-level ${etiqueta} counts sum to ${suma}, expected attending population ${asiste}`,
    )
  }
}

export function parsearHojaNivelActual(filas) {
  const columnas = mapaColumnas(filas)
  const total = conteosFila(filaTotal(filas), columnas)
  const menores = conteosFila(filaCeroACuatro(filas), columnas)
  const niveles = restarNiveles(total, menores)
  const asiste = total.asiste - menores.asiste
  verificarNiveles(asiste, niveles, '5+')

  const niveles25 = nivelesActualesVacios()
  let asiste25 = 0
  for (const fila of filasGrupo25Mas(filas)) {
    const parcial = conteosFila(fila, columnas)
    asiste25 += parcial.asiste
    for (const id of Object.keys(niveles25)) {
      niveles25[id] += parcial.niveles[id]
    }
  }
  verificarNiveles(asiste25, niveles25, '25+')

  return {
    titulo: String(filas[1]?.[0] || filas[0]?.[0] || ''),
    asiste,
    niveles,
    veinticincoMas: {
      asiste: asiste25,
      niveles: niveles25,
    },
  }
}

export function parsearLibroNivelActual(buffer) {
  const libro = XLSX.read(buffer, { type: 'buffer' })
  const hojas = []

  for (const nombre of libro.SheetNames) {
    if (HOJAS_IGNORADAS.has(normalizarNombre(nombre))) continue

    const filas = XLSX.utils.sheet_to_json(libro.Sheets[nombre], {
      header: 1,
      raw: true,
      defval: null,
    })
    const parseada = parsearHojaNivelActual(filas)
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
      'Current-level workbook is missing the jurisdiction total sheet',
    )
  }

  return { jurisdiccion, departamentos }
}
