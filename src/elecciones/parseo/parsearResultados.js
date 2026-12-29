import {
  CAMPOS_VOTOS,
  ESTADOS_MESA,
  TIPOS_ELECCION_DINE,
  TIPOS_MESA,
  TIPOS_PADRON,
  TIPOS_VOTO,
  cargoDesdeDine,
  normalizarEtiqueta,
  provinciaPorDistrito,
} from '@/elecciones/catalogo.js'
import { indicesColumnas, recorrerCsv } from '@/elecciones/parseo/parsearCsv.js'

const COLUMNAS = [
  'anio',
  'eleccion_tipo',
  'recuento_tipo',
  'padron_tipo',
  'distrito_id',
  'seccion_id',
  'seccion_nombre',
  'circuito_id',
  'mesa_id',
  'mesa_electores',
  'mesa_tipo',
  'cargo_id',
  'cargo_nombre',
  'agrupacion_id',
  'agrupacion_nombre',
  'lista_numero',
  'lista_nombre',
  'votos_tipo',
  'votos_cantidad',
]

const ENTERO = /^\d+$/

function conCache(resolver) {
  const cache = new Map()
  return valor => {
    let resultado = cache.get(valor)
    if (resultado === undefined) {
      resultado = resolver(normalizarEtiqueta(valor)) ?? null
      cache.set(valor, resultado)
    }
    return resultado
  }
}

const campoVoto = conCache(etiqueta => TIPOS_VOTO[etiqueta])
const padronValido = conCache(etiqueta => TIPOS_PADRON.includes(etiqueta))
const mesaConocida = conCache(etiqueta => TIPOS_MESA[etiqueta])
const estadoMesa = conCache(etiqueta => ESTADOS_MESA[etiqueta])

function entero(valor) {
  const limpio = valor.trim()
  return ENTERO.test(limpio) ? Number(limpio) : null
}

export function crearArea() {
  const area = {
    mesas: 0,
    mesasEscrutadas: 0,
    electores: 0,
    agrupaciones: new Map(),
  }
  for (const campo of CAMPOS_VOTOS) area[campo] = 0
  return area
}

function obtener(mapa, clave, crear) {
  let valor = mapa.get(clave)
  if (valor === undefined) {
    valor = crear()
    mapa.set(clave, valor)
  }
  return valor
}

export function sumarAgrupacion(area, id, nombre, votos, lista) {
  const agrupacion = obtener(area.agrupaciones, id, () => ({
    id,
    nombre,
    votos: 0,
    listas: new Map(),
  }))
  agrupacion.votos += votos
  if (lista) {
    const item = obtener(agrupacion.listas, lista.numero, () => ({
      numero: lista.numero,
      nombre: lista.nombre,
      votos: 0,
    }))
    item.votos += votos
  }
}

function tipoMesa(celda, distrito, mesa, origen) {
  if (origen.mesasSinTipo && !celda.trim()) {
    const { distritoExtranjeros, desdeMesa } = origen.mesasSinTipo
    return distrito === distritoExtranjeros && Number(mesa) >= desdeMesa
      ? 'extranjeros'
      : 'nativos'
  }
  return mesaConocida(celda)
}

// Aggregates a DINE per-mesa CSV into one area per cargo, district and section.
export async function parsearResultados(flujo, origen) {
  const cargos = new Map()
  const cargosVistos = new Map()
  const informe = {
    filas: 0,
    malformadas: 0,
    motivos: {},
    ejemplos: [],
    filasSinElectores: 0,
    cargosOmitidos: {},
    mesasExtranjerasExcluidas: 0,
    votosExtranjerosExcluidos: 0,
  }
  const excluidas = new Set()
  let c = null
  let metaValidada = null

  const descartar = (motivo, linea) => {
    informe.malformadas++
    informe.motivos[motivo] = (informe.motivos[motivo] || 0) + 1
    if (informe.ejemplos.length < 5) {
      informe.ejemplos.push(`${motivo}: ${linea.slice(0, 300)}`)
    }
  }

  informe.filas = await recorrerCsv(flujo, {
    onEncabezado: encabezados => {
      c = indicesColumnas(encabezados, COLUMNAS, ['estado_final'])
    },
    onFila: (celdas, linea) => {
      if (!celdas) return descartar('columnas', linea)

      const cargoId = celdas[c.cargo_id]
      const cargoNombre = celdas[c.cargo_nombre]
      const claveCargo = `${cargoId}|${cargoNombre}`
      let cargo = cargosVistos.get(claveCargo)
      if (cargo === undefined) {
        cargo = cargoDesdeDine(cargoNombre, cargoId.trim())
        cargosVistos.set(claveCargo, cargo)
      }
      if (cargo === null) {
        const nombre = cargoNombre.trim()
        informe.cargosOmitidos[nombre] =
          (informe.cargosOmitidos[nombre] || 0) + 1
        return
      }

      const meta = `${celdas[c.anio]}|${celdas[c.eleccion_tipo]}|${celdas[c.recuento_tipo]}`
      if (meta !== metaValidada) {
        const [anio, tipo, recuento] = meta.split('|').map(normalizarEtiqueta)
        if (
          Number(anio) !== origen.anio ||
          TIPOS_ELECCION_DINE[tipo] !== origen.tipo ||
          recuento.toLowerCase() !== origen.recuento
        ) {
          throw new Error(
            `Unexpected election metadata ${meta} for ${origen.id}`,
          )
        }
        metaValidada = meta
      }

      const distrito = entero(celdas[c.distrito_id])
      if (!distrito || !provinciaPorDistrito(distrito)) {
        return descartar('distrito', linea)
      }
      const seccion = entero(celdas[c.seccion_id])
      const circuito = celdas[c.circuito_id].trim()
      const mesaId = celdas[c.mesa_id].trim()
      if (seccion === null || !circuito || !mesaId) {
        return descartar('mesa', linea)
      }
      const electores = entero(celdas[c.mesa_electores])
      const votos = entero(celdas[c.votos_cantidad])
      // 2013 general lists placeholder mesas without electors and zero votes.
      if (votos === 0 && !celdas[c.mesa_electores].trim()) {
        informe.filasSinElectores++
        return
      }
      if (electores === null || votos === null) {
        return descartar('cantidad', linea)
      }
      const campo = campoVoto(celdas[c.votos_tipo])
      if (!campo) return descartar('votos_tipo', linea)
      if (!padronValido(celdas[c.padron_tipo])) {
        return descartar('padron_tipo', linea)
      }
      const tipo = tipoMesa(celdas[c.mesa_tipo], distrito, mesaId, origen)
      if (!tipo) return descartar('mesa_tipo', linea)

      let escrutada = null
      if (c.estado_final >= 0 && celdas[c.estado_final].trim()) {
        escrutada = estadoMesa(celdas[c.estado_final])
        if (escrutada === null) return descartar('estado_final', linea)
      }

      let agrupacionId = null
      let agrupacionNombre = null
      let lista = null
      if (campo === 'votosPositivos') {
        agrupacionId = celdas[c.agrupacion_id].trim()
        agrupacionNombre = celdas[c.agrupacion_nombre].trim()
        if (!agrupacionId || !agrupacionNombre) {
          return descartar('agrupacion', linea)
        }
        const numero = celdas[c.lista_numero].trim()
        const nombre = celdas[c.lista_nombre].trim()
        if (numero || nombre) lista = { numero: numero || nombre, nombre }
      }

      const claveMesa = `${circuito}|${mesaId}`
      if (tipo === 'extranjeros' && cargo !== 'gobernador') {
        excluidas.add(`${cargo}|${distrito}|${seccion}|${claveMesa}`)
        informe.votosExtranjerosExcluidos += votos
        return
      }

      const distritos = obtener(cargos, cargo, () => new Map())
      const secciones = obtener(distritos, distrito, () => new Map())
      const area = obtener(secciones, seccion, () => ({
        ...crearArea(),
        distrito,
        seccion,
        seccionNombre: celdas[c.seccion_nombre].trim(),
        detalleMesas: new Map(),
      }))
      if (!area.seccionNombre)
        area.seccionNombre = celdas[c.seccion_nombre].trim()

      let mesa = area.detalleMesas.get(claveMesa)
      if (mesa === undefined) {
        mesa = { electores, votos: 0, escrutada, tipo }
        area.detalleMesas.set(claveMesa, mesa)
      } else if (mesa.electores !== electores || mesa.tipo !== tipo) {
        return descartar('mesa_inconsistente', linea)
      }
      mesa.votos += votos
      if (escrutada !== null) mesa.escrutada = escrutada

      area[campo] += votos
      if (agrupacionId) {
        sumarAgrupacion(area, agrupacionId, agrupacionNombre, votos, lista)
      }
    },
  })

  informe.mesasExtranjerasExcluidas = excluidas.size

  for (const distritos of cargos.values()) {
    for (const secciones of distritos.values()) {
      for (const area of secciones.values()) {
        for (const mesa of area.detalleMesas.values()) {
          area.mesas++
          // Older files have no estado_final and list uncounted mesas with
          // every vote at zero.
          if (mesa.escrutada ?? mesa.votos > 0) {
            area.mesasEscrutadas++
            area.electores += mesa.electores
          }
        }
        delete area.detalleMesas
      }
    }
  }

  return { cargos, informe }
}
