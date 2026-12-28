import {
  claveCelda,
  esFilaPie,
  numeroEmae,
  textoCelda,
} from '@/actividad/emae/parseo/valores.js'
import {
  HOJAS_INGRESOS,
  HOJAS_PARTICIPACION,
  HOJAS_PUESTOS,
  SECTORES_CGI,
} from '@/actividad/generacion-ingreso/catalogo.js'
import { limpiarNombreCuadro } from '@/eph/normalizacion/areas.js'
import { columnasTrimestreEstrictas } from '@/eph/parseo/columnasTrimestre.js'
import { hojaPorNombre, leerLibroEph } from '@/eph/parseo/hojas.js'

const POR_NOMBRE = new Map(
  SECTORES_CGI.map(sector => [claveCelda(sector.nombre), sector]),
)
const POR_ID = new Map(SECTORES_CGI.map(sector => [sector.id, sector]))

function resolverSector(codigo, nombre) {
  const letra = textoCelda(codigo).toUpperCase()
  if (/^[A-P]$/.test(letra)) return POR_ID.get(letra)
  return POR_NOMBRE.get(claveCelda(limpiarNombreCuadro(textoCelda(nombre))))
}

export function valorCgi(valor, contexto = 'cell') {
  const texto = textoCelda(valor)
  if (!texto || texto === '///') return null
  if (typeof valor !== 'number' && !/^-?\d+([.,]\d+)?$/.test(texto)) {
    throw new Error(`Unexpected value "${texto}" in ${contexto}`)
  }
  const numero = numeroEmae(valor)
  return numero == null ? null : Math.round(numero * 10000) / 10000
}

function estadoDesdeNota(nota) {
  const clave = claveCelda(nota)
  if (clave.includes('provisori')) return 'provisorio'
  if (clave.includes('preliminar')) return 'preliminar'
  if (clave.includes('definitiv')) return 'definitivo'
  return null
}

function leerHoja(libro, nombre, { conResidual }) {
  const { filas } = hojaPorNombre(libro, nombre)
  const { columnas, indiceTrimestre } = columnasTrimestreEstrictas(
    filas,
    nombre,
    { desde: 2, ignorar: ['total'] },
  )

  const sectores = new Map()
  const notas = []
  for (const fila of filas.slice(indiceTrimestre + 1)) {
    if (esFilaPie(fila?.[0])) {
      notas.push(textoCelda(fila[0]))
      continue
    }
    const etiqueta = textoCelda(fila?.[1])
    if (!etiqueta) continue
    const sector = resolverSector(fila[0], etiqueta)
    if (!sector) throw new Error(`${nombre}: unknown sector "${etiqueta}"`)
    if (sectores.has(sector.id)) {
      throw new Error(`${nombre}: duplicated sector ${sector.id}`)
    }
    sectores.set(
      sector.id,
      new Map(
        columnas.map(columna => [
          columna.periodo,
          valorCgi(
            fila[columna.indice],
            `${nombre} ${sector.id} ${columna.periodo}`,
          ),
        ]),
      ),
    )
  }

  for (const sector of SECTORES_CGI) {
    if (sector.tipo === 'residual' && !conResidual) continue
    if (!sectores.has(sector.id)) {
      throw new Error(`${nombre}: missing sector ${sector.id}`)
    }
  }

  const porNumero = new Map()
  for (const nota of notas) {
    const match = nota.match(/^\((\d+)\)\s*(.*)$/)
    if (match) porNumero.set(match[1], match[2])
  }
  const estados = new Map()
  for (const columna of columnas) {
    const marca = columna.encabezadoAnio.match(/\((\d+)\)/)
    if (!marca) {
      estados.set(columna.anio, 'definitivo')
      continue
    }
    const estado = estadoDesdeNota(porNumero.get(marca[1]))
    if (!estado) {
      throw new Error(
        `${nombre}: unresolved status for year header "${columna.encabezadoAnio}"`,
      )
    }
    estados.set(columna.anio, estado)
  }

  return { nombre, columnas, sectores, estados, notas: [...porNumero.values()] }
}

function leerGrupo(libro, hojas, opciones) {
  return Object.entries(hojas).map(([campo, nombre]) => ({
    campo,
    ...leerHoja(libro, nombre, opciones),
  }))
}

function valoresDe(grupo, sectorId, periodo) {
  return Object.fromEntries(
    grupo.map(hoja => [hoja.campo, hoja.sectores.get(sectorId).get(periodo)]),
  )
}

export function parsearLibroCgi(buffer) {
  const libro = leerLibroEph(buffer)
  const hojasPuestos = leerGrupo(libro, HOJAS_PUESTOS, { conResidual: false })
  const hojasIngresos = leerGrupo(libro, HOJAS_INGRESOS, { conResidual: true })
  const hojasParticipacion = leerGrupo(libro, HOJAS_PARTICIPACION, {
    conResidual: true,
  })
  const todas = [...hojasPuestos, ...hojasIngresos, ...hojasParticipacion]

  const referencia = todas[0]
  const clave = referencia.columnas.map(c => c.periodo).join(',')
  for (const hoja of todas.slice(1)) {
    if (hoja.columnas.map(c => c.periodo).join(',') !== clave) {
      throw new Error(`${hoja.nombre} periods differ from ${referencia.nombre}`)
    }
  }

  const puestos = []
  const ingresos = []
  for (const { periodo, anio, trimestre } of referencia.columnas) {
    for (const sector of SECTORES_CGI) {
      const base = { periodo, anio, trimestre, sectorId: sector.id }
      if (sector.tipo !== 'residual') {
        puestos.push({
          ...base,
          ...valoresDe(hojasPuestos, sector.id, periodo),
        })
      }
      ingresos.push({
        ...base,
        ...valoresDe(hojasIngresos, sector.id, periodo),
        participacion: valoresDe(hojasParticipacion, sector.id, periodo),
      })
    }
  }

  const notas = new Map()
  for (const hoja of todas) {
    for (const nota of hoja.notas) {
      if (estadoDesdeNota(nota)) continue
      const llave = claveCelda(nota).replace(/publicas$/, 'publica')
      if (!notas.has(llave)) notas.set(llave, nota)
    }
  }

  return {
    puestos,
    ingresos,
    estados: [...hojasIngresos[0].estados].map(([anio, estado]) => ({
      anio,
      estado,
    })),
    notas: [...notas.values()],
  }
}
