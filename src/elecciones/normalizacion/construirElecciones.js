import { CALENDARIO_2027 } from '@/elecciones/calendario2027.js'
import {
  CARGOS_CON_RESULTADOS,
  ESTADOS,
  ESTADOS_PASO,
  PATRON_ID_ELECCION,
  PROVINCIAS,
  RUTAS_RESERVADAS,
  provinciaPublica,
} from '@/elecciones/catalogo.js'
import { FUENTES_ENCUESTAS, rutaEncuestas } from '@/elecciones/encuestas.js'
import { NO_DISPONIBLE, eleccionesHistoricas } from '@/elecciones/historicas.js'
import { eleccionesProvinciales2023 } from '@/elecciones/provinciales2023.js'

export const CALENDARIOS = [CALENDARIO_2027]

export function validarEleccion(eleccion) {
  const { id, fecha, fechaConfirmada, estado, fuentes } = eleccion
  if (!PATRON_ID_ELECCION.test(id) || RUTAS_RESERVADAS.includes(id)) {
    throw new Error(`Invalid election id ${id}`)
  }
  if (!ESTADOS.includes(estado))
    throw new Error(`${id}: invalid estado ${estado}`)
  if (!fuentes?.length || fuentes.some(item => !item.url || !item.consultado)) {
    throw new Error(`${id}: missing source`)
  }
  if (fecha === null && fechaConfirmada) {
    throw new Error(`${id}: confirmed date without a date`)
  }
  if (fecha !== null && !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    throw new Error(`${id}: invalid date ${fecha}`)
  }
}

function comparar(a, b) {
  if (a.anio !== b.anio) return a.anio - b.anio
  const fa = a.fecha ?? '9999'
  const fb = b.fecha ?? '9999'
  if (fa !== fb) return fa.localeCompare(fb)
  return a.id.localeCompare(b.id)
}

export function registroElecciones() {
  const elecciones = [
    ...eleccionesHistoricas(),
    ...eleccionesProvinciales2023(),
    ...CALENDARIOS.flatMap(calendario => calendario.elecciones),
  ]
  const ids = new Set()
  for (const eleccion of elecciones) {
    validarEleccion(eleccion)
    if (ids.has(eleccion.id))
      throw new Error(`Duplicate election ${eleccion.id}`)
    ids.add(eleccion.id)
  }
  return elecciones.sort(comparar)
}

export function cargosConResultados(eleccion) {
  return eleccion.cargos.filter(cargo => cargo in CARGOS_CON_RESULTADOS)
}

export function construirEleccion(eleccion, resultados = []) {
  // Imported results are the only automatic change of estado.
  const estado = resultados.length ? 'realizada' : eleccion.estado
  return {
    id: eleccion.id,
    anio: eleccion.anio,
    ambito: eleccion.provincia ? 'provincial' : 'nacional',
    provincia: provinciaPublica(eleccion.provincia),
    tipo: eleccion.tipo,
    fecha: eleccion.fecha,
    fechaConfirmada: eleccion.fechaConfirmada,
    estado,
    cargos: eleccion.cargos,
    simultaneaConNacional: eleccion.simultaneaConNacional,
    nota:
      resultados.length && eleccion.nota === NO_DISPONIBLE
        ? null
        : eleccion.nota,
    fuentes: eleccion.fuentes,
    resultados,
    ...(FUENTES_ENCUESTAS.some(item => item.eleccionId === eleccion.id)
      ? { encuestas: `/v1${rutaEncuestas(eleccion.id)}` }
      : {}),
  }
}

export function resumirEleccion(registro) {
  const { nota: _nota, fuentes: _fuentes, ...resumen } = registro
  return resumen
}

function construirPaso(paso, porId) {
  const distritos = new Set(paso.map(item => item.provincia?.id ?? 'nacional'))
  if (
    distritos.size !== paso.length ||
    distritos.size !== PROVINCIAS.length + 1
  ) {
    throw new Error('PASO status must list every district once')
  }
  return paso.map(item => {
    const distrito = item.provincia?.slug ?? 'nacional'
    if (!ESTADOS_PASO.includes(item.estado)) {
      throw new Error(`${distrito}: invalid PASO estado ${item.estado}`)
    }
    if (!item.fuente?.url || !item.fuente.consultado) {
      throw new Error(`${distrito}: missing PASO source`)
    }
    const conEleccion = !['sin-paso', 'sin-datos'].includes(item.estado)
    if (conEleccion ? !porId.has(item.eleccionId) : item.eleccionId !== null) {
      throw new Error(`${distrito}: invalid PASO election ${item.eleccionId}`)
    }
    return { ...item, provincia: provinciaPublica(item.provincia) }
  })
}

export function construirCalendario(calendario, registros) {
  const porId = new Map(registros.map(item => [item.id, item]))
  const jornadas = calendario.elecciones
    .map(item => {
      const registro = porId.get(item.id)
      return {
        eleccionId: registro.id,
        ambito: registro.ambito,
        provincia: registro.provincia,
        tipo: registro.tipo,
        fecha: registro.fecha,
        fechaConfirmada: registro.fechaConfirmada,
        estado: registro.estado,
        cargos: registro.cargos,
        simultaneaConNacional: registro.simultaneaConNacional,
        nota: registro.nota,
        fuente: registro.fuentes[0],
      }
    })
    .sort(
      (a, b) =>
        (a.fecha ?? '9999').localeCompare(b.fecha ?? '9999') ||
        a.eleccionId.localeCompare(b.eleccionId),
    )

  for (const hito of calendario.hitos) {
    if (!porId.has(hito.eleccionId) || !hito.fecha || !hito.fuente?.url) {
      throw new Error(
        `Invalid milestone ${hito.eleccionId} ${hito.descripcion}`,
      )
    }
  }

  return {
    anio: calendario.anio,
    actualizado: calendario.actualizado,
    nota: calendario.nota,
    jornadas,
    hitos: [...calendario.hitos].sort(
      (a, b) =>
        a.fecha.localeCompare(b.fecha) ||
        a.eleccionId.localeCompare(b.eleccionId),
    ),
    sinEleccionProvincial: calendario.sinEleccionProvincial.map(item => ({
      ...item,
      provincia: provinciaPublica(item.provincia),
    })),
    paso: construirPaso(calendario.paso, porId),
  }
}
