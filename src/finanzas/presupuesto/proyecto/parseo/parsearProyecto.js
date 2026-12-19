import { readFile } from 'node:fs/promises'
import { FINALIDADES } from '@/finanzas/presupuesto/catalogo.js'
import { redondear } from '@/finanzas/presupuesto/parseo/csv.js'
import {
  campoFinalidadFuncionId,
  campoFinalidadFuncionNombre,
  campoIncisoId,
  campoIncisoNombre,
  campoJurisdiccionId,
  campoJurisdiccionNombre,
  campoMonto,
  campoTipoRecursoId,
  campoTipoRecursoNombre,
  leerHojaCruda,
  leerTablaProyecto,
  parsearMontoPesos,
  pesosProyectoAMillones,
} from '@/finanzas/presupuesto/proyecto/parseo/tabla.js'

function idTexto(valor) {
  if (valor === null || valor === undefined || valor === '') return null
  if (typeof valor === 'number' && Number.isFinite(valor)) {
    return Number.isInteger(valor) ? String(valor) : String(valor)
  }
  const texto = String(valor).trim()
  return texto || null
}

function idEntero(valor) {
  const texto = idTexto(valor)
  if (texto === null) return null
  const n = Number.parseInt(texto, 10)
  return Number.isFinite(n) ? n : null
}

function nombreCatalogoFinalidad(id) {
  return FINALIDADES.find(item => item.id === id)?.nombre || null
}

function nombreCatalogoFuncion(finalidadId, funcionId) {
  return (
    FINALIDADES.find(item => item.id === finalidadId)?.funciones.find(
      item => item.id === funcionId,
    )?.nombre || null
  )
}

function parsearCodigoFinalidadFuncion(valor) {
  const texto = String(valor ?? '')
    .trim()
    .replace(',', '.')
  const match = texto.match(/^(\d+)\.(\d+)$/)
  if (!match) return null
  return {
    finalidadId: Number.parseInt(match[1], 10),
    funcionId: Number.parseInt(match[2], 10),
  }
}

function ordenarIds(a, b) {
  const na = Number(a)
  const nb = Number(b)
  if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) return na - nb
  return String(a).localeCompare(String(b), 'es')
}

export function parsearFinalidadFilas(filas) {
  const porFinalidad = new Map()
  const porJurisdiccion = new Map()
  let gastoPesos = 0

  for (const fila of filas) {
    const monto = parsearMontoPesos(campoMonto(fila))
    if (monto === null) continue
    gastoPesos += monto

    const codigo = parsearCodigoFinalidadFuncion(campoFinalidadFuncionId(fila))
    if (codigo) {
      if (!porFinalidad.has(codigo.finalidadId)) {
        porFinalidad.set(codigo.finalidadId, {
          id: codigo.finalidadId,
          nombre:
            nombreCatalogoFinalidad(codigo.finalidadId) ||
            `Finalidad ${codigo.finalidadId}`,
          funciones: new Map(),
        })
      }
      const finalidad = porFinalidad.get(codigo.finalidadId)
      const nombreFuncion =
        String(campoFinalidadFuncionNombre(fila) || '').trim() ||
        nombreCatalogoFuncion(codigo.finalidadId, codigo.funcionId) ||
        `Función ${codigo.funcionId}`
      const actual = finalidad.funciones.get(codigo.funcionId) || {
        id: codigo.funcionId,
        nombre: nombreFuncion,
        pesos: 0,
      }
      actual.pesos += monto
      if (!actual.nombre) actual.nombre = nombreFuncion
      finalidad.funciones.set(codigo.funcionId, actual)
    }

    const jurId = idTexto(campoJurisdiccionId(fila))
    if (jurId) {
      const actual = porJurisdiccion.get(jurId) || {
        id: jurId,
        nombre: String(campoJurisdiccionNombre(fila) || '').trim(),
        pesos: 0,
      }
      actual.pesos += monto
      if (!actual.nombre) {
        actual.nombre = String(campoJurisdiccionNombre(fila) || '').trim()
      }
      porJurisdiccion.set(jurId, actual)
    }
  }

  const finalidades = [...porFinalidad.values()]
    .sort((a, b) => a.id - b.id)
    .map(finalidad => {
      const funciones = [...finalidad.funciones.values()]
        .sort((a, b) => a.id - b.id)
        .map(funcion => ({
          id: funcion.id,
          nombre: funcion.nombre,
          credito: pesosProyectoAMillones(funcion.pesos),
        }))
      const credito = redondear(
        funciones.reduce((acc, funcion) => acc + (funcion.credito || 0), 0),
      )
      return {
        id: finalidad.id,
        nombre: finalidad.nombre,
        credito,
        funciones,
      }
    })

  const jurisdicciones = [...porJurisdiccion.values()]
    .sort((a, b) => ordenarIds(a.id, b.id))
    .map(item => ({
      id: item.id,
      nombre: item.nombre,
      credito: pesosProyectoAMillones(item.pesos),
    }))

  return {
    gastoTotal: pesosProyectoAMillones(gastoPesos),
    gastoPesos,
    finalidades,
    jurisdicciones,
  }
}

export function parsearIncisosFilas(filas) {
  const porInciso = new Map()
  let gastoPesos = 0

  for (const fila of filas) {
    const monto = parsearMontoPesos(campoMonto(fila))
    if (monto === null) continue
    gastoPesos += monto
    const id = idTexto(campoIncisoId(fila))
    if (!id) continue
    const actual = porInciso.get(id) || {
      id,
      nombre: String(campoIncisoNombre(fila) || '').trim(),
      pesos: 0,
    }
    actual.pesos += monto
    if (!actual.nombre) {
      actual.nombre = String(campoIncisoNombre(fila) || '').trim()
    }
    porInciso.set(id, actual)
  }

  return {
    gastoTotal: pesosProyectoAMillones(gastoPesos),
    gastoPesos,
    incisos: [...porInciso.values()]
      .sort((a, b) => ordenarIds(a.id, b.id))
      .map(item => ({
        id: item.id,
        nombre: item.nombre,
        credito: pesosProyectoAMillones(item.pesos),
      })),
  }
}

function esFigurativa(id, nombre) {
  const codigo = String(id ?? '')
  return codigo === '41' || /figurativ/i.test(String(nombre || ''))
}

export function parsearRecursosFilas(filas) {
  const porTipo = new Map()
  let figurativasPesos = 0
  let tieneFigurativas = false

  for (const fila of filas) {
    const monto = parsearMontoPesos(campoMonto(fila))
    if (monto === null) continue
    const id = idTexto(campoTipoRecursoId(fila))
    const nombre = String(campoTipoRecursoNombre(fila) || '').trim()
    if (!id && !nombre) continue

    if (esFigurativa(id, nombre)) {
      tieneFigurativas = true
      figurativasPesos += monto
      continue
    }

    const clave = id || nombre
    const actual = porTipo.get(clave) || {
      id: id || clave,
      nombre,
      pesos: 0,
    }
    actual.pesos += monto
    if (!actual.nombre) actual.nombre = nombre
    porTipo.set(clave, actual)
  }

  const tipos = [...porTipo.values()]
    .sort((a, b) => ordenarIds(a.id, b.id))
    .map(item => ({
      id: item.id,
      nombre: item.nombre,
      monto: pesosProyectoAMillones(item.pesos),
    }))

  const recursosTotal = redondear(
    tipos.reduce((acc, item) => acc + (item.monto || 0), 0),
  )

  const resultado = { recursosTotal, tipos }
  if (tieneFigurativas) {
    resultado.figurativas = pesosProyectoAMillones(figurativasPesos)
  }
  return resultado
}

function celda(fila, idx) {
  return fila?.[idx]
}

export function parsearNinezFilas(filas, gastoTotalMillones) {
  const idxEncabezado = filas.findIndex(fila =>
    (fila || []).some(celdaValor => String(celdaValor ?? '').trim() === 'SAF'),
  )
  if (idxEncabezado < 0) {
    throw new Error('childhood budget sheet is missing the SAF header')
  }

  const encabezados = (filas[idxEncabezado] || []).map(valor =>
    String(valor ?? '').trim(),
  )
  const idxSaf = encabezados.findIndex(valor => valor === 'SAF')
  const idxPg = encabezados.findIndex(valor => valor === 'PG')
  const idxAct = encabezados.findIndex(valor => valor === 'ACT')
  const idxPond = encabezados.findIndex(valor => valor === 'POND')
  const idxCredito = encabezados.findIndex(
    valor => valor === '2027' || valor === 2027,
  )
  const idxPondMonto = encabezados.findIndex(
    valor => String(valor).includes('$') && String(valor).includes('POND'),
  )
  const idxTotal = filas.findIndex(fila =>
    (fila || []).some(
      valor =>
        String(valor ?? '')
          .trim()
          .toUpperCase() === 'TOTAL',
    ),
  )

  const porPrograma = new Map()
  let creditoPesos = 0
  let ponderadoPesos = 0

  for (const fila of filas.slice(idxEncabezado + 1)) {
    if (!fila) continue
    if (
      (fila || []).some(
        valor =>
          String(valor ?? '')
            .trim()
            .toUpperCase() === 'TOTAL',
      )
    ) {
      continue
    }
    const saf = idEntero(celda(fila, idxSaf))
    const programa = idEntero(celda(fila, idxPg))
    if (saf === null || programa === null) continue

    const ponderador = parsearMontoPesos(celda(fila, idxPond)) ?? 0
    const credito = parsearMontoPesos(celda(fila, idxCredito)) ?? 0
    const creditoPonderado =
      parsearMontoPesos(celda(fila, idxPondMonto)) ?? credito * ponderador
    creditoPesos += credito
    ponderadoPesos += creditoPonderado

    const clave = `${saf}|${programa}`
    const actual = porPrograma.get(clave) || {
      saf,
      programa,
      actividades: new Set(),
      credito: 0,
      creditoPonderado: 0,
    }
    const actividad = idEntero(celda(fila, idxAct))
    if (actividad !== null) actual.actividades.add(actividad)
    actual.credito += credito
    actual.creditoPonderado += creditoPonderado
    porPrograma.set(clave, actual)
  }

  if (idxTotal >= 0) {
    const totalFila = filas[idxTotal]
    const totalCredito = parsearMontoPesos(celda(totalFila, idxCredito))
    const totalPonderado = parsearMontoPesos(celda(totalFila, idxPondMonto))
    if (totalCredito !== null) creditoPesos = totalCredito
    if (totalPonderado !== null) ponderadoPesos = totalPonderado
  }

  const total = pesosProyectoAMillones(creditoPesos)
  const totalPonderado = pesosProyectoAMillones(ponderadoPesos)
  const pctGasto =
    gastoTotalMillones && totalPonderado
      ? redondear((totalPonderado / gastoTotalMillones) * 100)
      : null

  const programas = [...porPrograma.values()]
    .sort((a, b) => a.saf - b.saf || a.programa - b.programa)
    .map(item => {
      const credito = pesosProyectoAMillones(item.credito)
      const creditoPonderado = pesosProyectoAMillones(item.creditoPonderado)
      const programa = {
        saf: item.saf,
        programa: item.programa,
        ponderador:
          item.credito > 0
            ? redondear(item.creditoPonderado / item.credito)
            : null,
        credito,
        creditoPonderado,
      }
      if (item.actividades.size === 1) {
        programa.actividad = [...item.actividades][0]
      }
      return programa
    })

  return {
    anio: 2027,
    total,
    totalPonderado,
    pctGasto,
    programas,
  }
}

export async function parsearFinalidadArchivo(rutaArchivo) {
  return parsearFinalidadFilas(await leerTablaProyecto(rutaArchivo))
}

export async function parsearIncisosArchivo(rutaArchivo) {
  return parsearIncisosFilas(await leerTablaProyecto(rutaArchivo))
}

export async function parsearRecursosArchivo(rutaArchivo) {
  return parsearRecursosFilas(await leerTablaProyecto(rutaArchivo))
}

export async function parsearNinezArchivo(rutaArchivo, gastoTotalMillones) {
  const buffer = await readFile(rutaArchivo)
  return parsearNinezFilas(leerHojaCruda(buffer, '$$$'), gastoTotalMillones)
}
