import axios from 'axios'
import { logGrupo, logMensaje } from '@/log.js'
import { ENTIDADES_CNV_FAL, PLANES_CNV_FAL } from './entidadesCnvFal.js'

const SITIO_CNV = 'https://site.cnv.gov.ar'
export const REGISTRO_CNV_FAL_URL = `${SITIO_CNV}/fondos-asistencia-laboral`
const CATALOGOS_CNV = `${SITIO_CNV}/api/v1/catalogos`

// La CNV devuelve una lista vacía cuando el tamaño de página es demasiado grande.
const TAMANO_PAGINA = 50
const MAX_PAGINAS = 40

const VEHICULOS = {
  FCI: { vehiculo: 'fci_abierto', seccion: 'fondos-comunes' },
  FF: { vehiculo: 'fideicomiso', seccion: 'fideicomisos-financieros' },
}

const log = logGrupo({
  fuente: 'extraerRegistroCnvFal',
  tipo: 'extraccion',
})

function limpiar(valor) {
  return String(valor ?? '')
    .replace(/\s+/g, ' ')
    .trim()
}

function normalizar(valor) {
  return limpiar(valor)
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

function fecha(valor) {
  const coincidencia = String(valor ?? '').match(/^\d{4}-\d{2}-\d{2}/)
  return coincidencia ? coincidencia[0] : null
}

function slug(valor) {
  return normalizar(valor)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

async function consultarCatalogo(nombre, params = {}) {
  for (let intento = 0; ; intento++) {
    const respuesta = await axios.get(`${CATALOGOS_CNV}/${nombre}`, {
      params,
      timeout: 30000,
      headers: {
        Accept: 'application/json',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      },
      validateStatus: status =>
        status === 429 || (status >= 200 && status < 300),
    })

    if (respuesta.status === 429) {
      if (intento >= 2) throw new Error(`CNV limitó las consultas a ${nombre}`)
      const espera = Math.min(
        Number(respuesta.headers['retry-after']) || 60,
        90,
      )
      await new Promise(resolve => setTimeout(resolve, espera * 1000))
      continue
    }

    if (respuesta.status === 204) return []
    if (!Array.isArray(respuesta.data)) {
      throw new Error(`Respuesta inesperada de la CNV en ${nombre}`)
    }

    return respuesta.data
  }
}

async function consultarCatalogoPaginado(nombre) {
  const filas = []

  for (let pagina = 1; pagina <= MAX_PAGINAS; pagina++) {
    const lote = await consultarCatalogo(nombre, {
      pagina,
      tamanoPagina: TAMANO_PAGINA,
    })
    const total = Number(lote[0]?.totalElementos) || 0
    const validas = lote.filter(fila => fila?.id != null)

    if (total === 0 || validas.length === 0) {
      if (pagina > 1)
        throw new Error(`Paginación incompleta de la CNV en ${nombre}`)
      return filas
    }

    filas.push(...validas)
    if (filas.length >= total) return filas
  }

  throw new Error(`Demasiadas páginas de la CNV en ${nombre}`)
}

function crearEntidad(id, denominacion, estado, cantidadVehiculos) {
  const nombre = limpiar(denominacion)
  const marca = ENTIDADES_CNV_FAL[id]

  return {
    id,
    denominacion: nombre,
    entidad: marca?.entidad ?? slug(nombre),
    nombreComercial: marca?.nombreComercial ?? nombre,
    estado: limpiar(estado) || null,
    cantidadVehiculos,
    enlace: `${REGISTRO_CNV_FAL_URL}?fiduciarioId=${id}`,
  }
}

function crearVehiculo(fila) {
  const tipo = VEHICULOS[fila.tipoFAL]

  if (!tipo || fila.serieID == null || fila.numeroFF == null) {
    throw new Error(
      `Vehículo FAL de la CNV no reconocido: ${JSON.stringify(fila)}`,
    )
  }

  return {
    numeroRegistro: Number(fila.numeroFF),
    serieId: Number(fila.serieID),
    denominacion: limpiar(fila.denominacion),
    vehiculo: tipo.vehiculo,
    entidadHabilitadaId: Number(fila.entidadHabilitadaId),
    entidadHabilitada: limpiar(fila.entidadHabilitada),
    fechaAutorizacion: fecha(fila.fechaAutorizacion),
    enlace: `${SITIO_CNV}/${tipo.seccion}/fondo-asistencia-laboral/detalles/${fila.serieID}`,
    contratoUrl: fila.contratoUrl || null,
  }
}

/**
 * Arma el registro oficial de entidades habilitadas y vehículos FAL de la CNV.
 */
export function construirRegistroCnvFal({
  instrumentos,
  entidades,
  cuotapartes = [],
  fechaActualizacion = new Date().toISOString(),
}) {
  const vehiculos = instrumentos
    .map(crearVehiculo)
    .sort((a, b) => a.numeroRegistro - b.numeroRegistro)

  if (vehiculos.length === 0) {
    throw new Error('La CNV no devolvió vehículos FAL')
  }
  if (entidades.length === 0) {
    throw new Error('La CNV no devolvió entidades habilitadas FAL')
  }

  const cantidades = new Map()
  for (const vehiculo of vehiculos) {
    cantidades.set(
      vehiculo.entidadHabilitadaId,
      (cantidades.get(vehiculo.entidadHabilitadaId) ?? 0) + 1,
    )
  }

  const porId = new Map()
  for (const entidad of entidades) {
    const id = Number(entidad.id)
    porId.set(
      id,
      crearEntidad(
        id,
        entidad.denominacion,
        entidad.estado,
        cantidades.get(id) ?? 0,
      ),
    )
  }

  for (const vehiculo of vehiculos) {
    const id = vehiculo.entidadHabilitadaId
    if (!porId.has(id)) {
      porId.set(
        id,
        crearEntidad(id, vehiculo.entidadHabilitada, null, cantidades.get(id)),
      )
    }
  }

  return {
    fechaActualizacion,
    fuenteUrl: REGISTRO_CNV_FAL_URL,
    entidadesHabilitadas: [...porId.values()].sort((a, b) =>
      a.denominacion.localeCompare(b.denominacion, 'es', {
        sensitivity: 'base',
      }),
    ),
    vehiculos,
    cuotapartes: cuotapartes.map(fila => ({
      id: fila.id,
      fecha: fecha(fila.fechaDocumento),
      fechaRecepcion: fecha(fila.fechaRecepcion),
      enlace: fila.url || null,
    })),
  }
}

/**
 * Vincula cada alternativa comercial con sus vehículos del registro CNV y
 * completa el tipo de vehículo y la sociedad gerente cuando faltan.
 */
export function vincularAlternativasCnvFal(alternativas, registro) {
  const entidades = registro?.entidadesHabilitadas ?? []
  const vehiculos = registro?.vehiculos ?? []

  return alternativas.map(alternativa => {
    const ids = new Set(
      entidades
        .filter(entidad => entidad.entidad === alternativa.entidad)
        .map(entidad => entidad.id),
    )
    const propios = vehiculos.filter(vehiculo =>
      ids.has(vehiculo.entidadHabilitadaId),
    )

    if (propios.length === 0) {
      return { ...alternativa, vehiculosCnv: [] }
    }

    const clave = `${alternativa.entidad}:${alternativa.plan}`
    let vinculados = propios
    if (alternativa.plan && Object.hasOwn(PLANES_CNV_FAL, clave)) {
      const patron = PLANES_CNV_FAL[clave]
      vinculados = patron
        ? propios.filter(vehiculo =>
            patron.test(normalizar(vehiculo.denominacion)),
          )
        : []
    } else if (alternativa.plan && propios.length > 1) {
      vinculados = []
    }

    const referencia = vinculados.length ? vinculados : propios
    const tipos = new Set(referencia.map(vehiculo => vehiculo.vehiculo))
    const gerentes = new Set(
      referencia.map(vehiculo => vehiculo.entidadHabilitada),
    )

    return {
      ...alternativa,
      vehiculo:
        alternativa.vehiculo ?? (tipos.size === 1 ? [...tipos][0] : null),
      sociedadGerente:
        alternativa.sociedadGerente ??
        (gerentes.size === 1 ? [...gerentes][0] : null),
      vehiculosCnv: vinculados.map(vehiculo => vehiculo.numeroRegistro),
    }
  })
}

export async function extraerRegistroCnvFal() {
  const instrumentos = await consultarCatalogo('fal-instrumentos-autorizados')
  const entidades = await consultarCatalogoPaginado(
    'fal-entidades-habilitadas-completo-paginado',
  )
  const cuotapartes = await consultarCatalogo(
    'fal-ultimos-valores-diarios-de-cuotaparte',
    { pagina: 1, tamanoPagina: 10 },
  )

  const registro = construirRegistroCnvFal({
    instrumentos,
    entidades,
    cuotapartes: cuotapartes.filter(fila => fila?.id != null),
  })

  logMensaje(log, 'Registro FAL de la CNV extraído', {
    entidades: registro.entidadesHabilitadas.length,
    vehiculos: registro.vehiculos.length,
  })

  return registro
}
