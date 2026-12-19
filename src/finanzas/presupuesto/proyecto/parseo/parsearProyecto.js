import { readFile } from 'node:fs/promises'
import { FINALIDADES } from '@/finanzas/presupuesto/catalogo.js'
import { redondear } from '@/finanzas/presupuesto/parseo/csv.js'
import {
  campoFinalidadFuncionId,
  campoFinalidadFuncionNombre,
  campoIncisoId,
  campoIncisoNombre,
  campoCodigoPorNombre,
  campoJurisdiccionId,
  campoJurisdiccionNombre,
  campoMonto,
  campoNombrePorToken,
  campoTipoRecursoId,
  campoTipoRecursoNombre,
  leerHojaCruda,
  leerTablaProyecto,
  normalizarClave,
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

function texto(valor) {
  const limpio = String(valor ?? '').trim()
  return limpio || null
}

function servicioDesdeApertura(fila) {
  const entidadId = idEntero(campoCodigoPorNombre(fila, 'entidad'))
  const entidadNombre = texto(campoNombrePorToken(fila, 'entidad'))
  if (entidadId) return entidadNombre
  return (
    texto(campoNombrePorToken(fila, 'subjurisdiccion')) ||
    texto(campoJurisdiccionNombre(fila)) ||
    entidadNombre
  )
}

export function indexarApertura(filas) {
  return (filas || []).map(fila => ({
    jurisdiccionId: idTexto(campoJurisdiccionId(fila)),
    jurisdiccionNombre: texto(campoJurisdiccionNombre(fila)),
    entidadId: idEntero(campoCodigoPorNombre(fila, 'entidad')),
    servicio: servicioDesdeApertura(fila),
    programa: idEntero(
      campoCodigoPorNombre(fila, 'programa', { excluirSub: true }),
    ),
    programaNombre: texto(
      campoNombrePorToken(fila, 'programa', { excluirSub: true }),
    ),
    subprograma: idEntero(campoCodigoPorNombre(fila, 'subprograma')),
    subprogramaNombre: texto(campoNombrePorToken(fila, 'subprograma')),
    proyecto: idEntero(campoCodigoPorNombre(fila, 'proyecto')),
    proyectoNombre: texto(campoNombrePorToken(fila, 'proyecto')),
    actividad: idEntero(campoCodigoPorNombre(fila, 'actividad')),
    actividadNombre: texto(campoNombrePorToken(fila, 'actividad')),
  }))
}

function candidatosApertura(indice, fila) {
  let candidatos = indice.filter(item => item.programa === fila.programa)
  if (fila.subprograma) {
    const porSub = candidatos.filter(
      item => item.subprograma === fila.subprograma,
    )
    if (porSub.length) candidatos = porSub
  }
  if (fila.proyecto) {
    const porPy = candidatos.filter(item => item.proyecto === fila.proyecto)
    if (porPy.length) candidatos = porPy
  }
  if (fila.actividad) {
    const porAct = candidatos.filter(item => item.actividad === fila.actividad)
    if (porAct.length) candidatos = porAct
  }
  return candidatos
}

function serviciosUnicos(candidatos) {
  const mapa = new Map()
  for (const item of candidatos) {
    const clave = `${item.jurisdiccionId}|${item.entidadId}|${item.servicio}`
    if (!mapa.has(clave)) mapa.set(clave, item)
  }
  return [...mapa.values()]
}

function resolverFilaNinez(fila, indice) {
  if (!indice.length) return null
  const candidatos = candidatosApertura(indice, fila)
  const porSaf = candidatos.filter(item => item.entidadId === fila.saf)
  if (porSaf.length) return porSaf[0]

  if (fila.actividadNombre) {
    const nombre = normalizarClave(fila.actividadNombre)
    const porNombre = candidatos.filter(
      item =>
        normalizarClave(item.actividadNombre) === nombre ||
        normalizarClave(item.programaNombre) === nombre ||
        normalizarClave(item.subprogramaNombre) === nombre,
    )
    const servicios = serviciosUnicos(porNombre)
    if (servicios.length === 1) return servicios[0]
  }

  const servicios = serviciosUnicos(candidatos)
  if (servicios.length === 1) return servicios[0]
  return null
}

function resolverProgramaNinez(saf, programa, filas, indice) {
  const ordenadas = [...filas].sort(
    (a, b) => (b.credito || 0) - (a.credito || 0),
  )
  for (const fila of ordenadas) {
    const match = resolverFilaNinez({ ...fila, saf, programa }, indice)
    if (match) return match
  }
  return null
}

function nombreDesdeIndice(indice, match, campoId, campoNombre, id) {
  if (!match || id === null || id === undefined) return null
  const hit = indice.find(
    item =>
      item.programa === match.programa &&
      item.jurisdiccionId === match.jurisdiccionId &&
      item.entidadId === match.entidadId &&
      item[campoId] === id,
  )
  return hit?.[campoNombre] || null
}

export function parsearNinezFilas(
  filas,
  gastoTotalMillones,
  aperturaFilas = [],
) {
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
  const idxSp = encabezados.findIndex(valor => valor === 'SP')
  const idxPy = encabezados.findIndex(valor => valor === 'PY')
  const idxAct = encabezados.findIndex(valor => valor === 'ACT')
  const idxActividad = encabezados.findIndex(valor => valor === 'Actividad')
  const idxObra = encabezados.findIndex(valor => valor === 'Obra')
  const idxPond = encabezados.findIndex(valor => valor === 'POND')
  const idxCredito = encabezados.findIndex(
    valor => valor === '2027' || valor === 2027,
  )
  const idxPondMonto = encabezados.findIndex(
    valor => String(valor).includes('$') && String(valor).includes('POND'),
  )
  const indiceApertura = indexarApertura(aperturaFilas)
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
      ponderadores: [],
      filas: [],
      subprogramas: new Map(),
      proyectos: new Map(),
      credito: 0,
      creditoPonderado: 0,
    }
    const actividad = idEntero(celda(fila, idxAct))
    const subprograma = idEntero(celda(fila, idxSp))
    const proyecto = idEntero(celda(fila, idxPy))
    if (actividad !== null) actual.actividades.add(actividad)
    actual.ponderadores.push(ponderador)
    actual.filas.push({
      saf,
      programa,
      subprograma,
      proyecto,
      actividad,
      actividadNombre: texto(celda(fila, idxActividad)),
      obraNombre: texto(celda(fila, idxObra)),
      ponderador,
      credito,
      creditoPonderado,
    })
    if (subprograma) {
      const sub = actual.subprogramas.get(subprograma) || {
        id: subprograma,
        credito: 0,
        creditoPonderado: 0,
      }
      sub.credito += credito
      sub.creditoPonderado += creditoPonderado
      actual.subprogramas.set(subprograma, sub)
    }
    if (proyecto) {
      const proy = actual.proyectos.get(proyecto) || {
        id: proyecto,
        nombre: texto(celda(fila, idxObra)),
        credito: 0,
        creditoPonderado: 0,
      }
      proy.credito += credito
      proy.creditoPonderado += creditoPonderado
      if (!proy.nombre) proy.nombre = texto(celda(fila, idxObra))
      actual.proyectos.set(proyecto, proy)
    }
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
    .filter(item => item.credito > 0)
    .map(item => {
      const credito = pesosProyectoAMillones(item.credito)
      const creditoPonderado = pesosProyectoAMillones(item.creditoPonderado)
      const match = resolverProgramaNinez(
        item.saf,
        item.programa,
        item.filas,
        indiceApertura,
      )
      const ponderadores = item.ponderadores.filter(valor =>
        Number.isFinite(valor),
      )
      const programa = {
        saf: item.saf,
        safNombre: match?.servicio || null,
        servicio: match?.servicio || null,
        jurisdiccion: match
          ? {
              id: match.jurisdiccionId,
              nombre: match.jurisdiccionNombre,
            }
          : null,
        programa: item.programa,
        programaNombre: match?.programaNombre || null,
        ponderador:
          item.credito > 0
            ? redondear(item.creditoPonderado / item.credito)
            : null,
        ponderadorMin: ponderadores.length
          ? redondear(Math.min(...ponderadores))
          : null,
        ponderadorMax: ponderadores.length
          ? redondear(Math.max(...ponderadores))
          : null,
        credito,
        creditoPonderado,
      }
      if (item.actividades.size === 1) {
        programa.actividad = [...item.actividades][0]
      }
      if (item.subprogramas.size) {
        programa.subprogramas = [...item.subprogramas.values()]
          .filter(sub => sub.credito > 0)
          .sort((a, b) => b.creditoPonderado - a.creditoPonderado)
          .map(sub => ({
            id: sub.id,
            nombre:
              nombreDesdeIndice(
                indiceApertura,
                match,
                'subprograma',
                'subprogramaNombre',
                sub.id,
              ) || null,
            credito: pesosProyectoAMillones(sub.credito),
            creditoPonderado: pesosProyectoAMillones(sub.creditoPonderado),
          }))
      }
      if (item.proyectos.size) {
        programa.proyectos = [...item.proyectos.values()]
          .filter(proy => proy.credito > 0)
          .sort((a, b) => b.creditoPonderado - a.creditoPonderado)
          .map(proy => ({
            id: proy.id,
            nombre:
              nombreDesdeIndice(
                indiceApertura,
                match,
                'proyecto',
                'proyectoNombre',
                proy.id,
              ) ||
              proy.nombre ||
              null,
            credito: pesosProyectoAMillones(proy.credito),
            creditoPonderado: pesosProyectoAMillones(proy.creditoPonderado),
          }))
      }
      return programa
    })
    .sort(
      (a, b) =>
        (b.creditoPonderado || 0) - (a.creditoPonderado || 0) ||
        a.saf - b.saf ||
        a.programa - b.programa,
    )

  const porJurisdiccionMapa = new Map()
  for (const programa of programas) {
    const nombre = programa.jurisdiccion?.nombre
    if (!nombre) continue
    porJurisdiccionMapa.set(
      nombre,
      (porJurisdiccionMapa.get(nombre) || 0) + (programa.creditoPonderado || 0),
    )
  }
  const porJurisdiccion = [...porJurisdiccionMapa.entries()]
    .map(([jurisdiccion, creditoPonderado]) => ({
      jurisdiccion,
      creditoPonderado: redondear(creditoPonderado),
    }))
    .sort((a, b) => b.creditoPonderado - a.creditoPonderado)

  return {
    anio: 2027,
    total,
    totalPonderado,
    pctGasto,
    programas,
    porJurisdiccion,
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

export async function parsearNinezArchivo(
  rutaArchivo,
  gastoTotalMillones,
  rutaApertura,
) {
  const buffer = await readFile(rutaArchivo)
  const aperturaFilas = rutaApertura
    ? await leerTablaProyecto(rutaApertura)
    : []
  return parsearNinezFilas(
    leerHojaCruda(buffer, '$$$'),
    gastoTotalMillones,
    aperturaFilas,
  )
}
