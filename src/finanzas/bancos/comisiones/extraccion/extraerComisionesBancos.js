import axios from 'axios'
import { logGrupo, logError } from '@/log.js'
import { datosEntidadBancaria } from '@/finanzas/bancos/comisiones/extraccion/entidadesBancarias.js'

const log = logGrupo({
  fuente: 'extraerComisionesBancos',
  tipo: 'extraccion',
})

export const URL_COMISIONES_BCRA = 'https://www.bcra.gob.ar/comisiones-cargos/'
const URL_DATOS =
  'https://www.bcra.gob.ar/api/endpoints/comisiones-cargos.php?category='
const URL_TEXTOS =
  'https://www.bcra.gob.ar/wp-json/bcra/v1/comisiones-cargos-textos'

const CAJERO_EXTERIOR = 'Uso de cajero automático en el exterior'

const CONCEPTOS_CAJA_AHORRO = {
  mantenimientoMensual: 'Apertura y mantenimiento de cuenta mensual',
  tarjetaDebitoApertura: 'Provisión tarjeta débito a titulares en la apertura',
  tarjetaDebitoAdicional: 'Emisión de tarjeta de débito adicional',
  reposicionTarjetaDebito:
    'Reposición de tarjetas de débito por robo o extravío',
  cajeroSucursalPropia:
    'Uso de cajeros automáticos en sucursales de la entidad',
  cajeroFueraSucursal:
    'Uso de cajero automático fuera de casa operativa de la entidad',
  cajeroOtraEntidadMismaRed:
    'Uso de cajero automático de otra entidad, misma red',
  cajeroOtraEntidadOtraRed:
    'Uso de cajero automático de otra entidad, distinta red',
  cajeroExterior: CAJERO_EXTERIOR,
}

const CONCEPTOS_CUENTA_CORRIENTE = {
  mantenimientoMensual: 'Mantenimiento de cuenta corriente',
  talonario50Cheques: 'Talonario por cheques - 50-',
}

const CONCEPTOS_TARJETA = {
  emision: 'ServicioEmision',
  renovacionAnual: 'ServicioRenovacion',
  mantenimientoMensual: 'AdministracionMantenimiento',
  reposicion: 'ReposicionReimpresion',
  tarjetaAdicional: 'TarjetasAdicionales',
}

const CONCEPTOS_PAQUETE = {
  mantenimientoMensual: 'Servicio de mantenimiento del paquete',
}

const CONCEPTOS_PAQUETE_PREVISIONAL = {
  mantenimientoMensual:
    'Paquete Previsional con adelanto de Haberes Jubilatorios - Servicio de mantenimiento del paquete',
}

/** El orden coincide con las categorías 1 a 12 del BCRA. */
const PRODUCTOS = [
  ['caja-ahorro', 'Caja de ahorro', 'cuentas', CONCEPTOS_CAJA_AHORRO],
  [
    'cuenta-corriente',
    'Cuenta corriente',
    'cuentas',
    CONCEPTOS_CUENTA_CORRIENTE,
  ],
  ['tarjeta-black', 'Tarjeta Black/Signature', 'tarjetas', CONCEPTOS_TARJETA],
  ['tarjeta-platinum', 'Tarjeta Platinum', 'tarjetas', CONCEPTOS_TARJETA],
  ['tarjeta-gold', 'Tarjeta Gold', 'tarjetas', CONCEPTOS_TARJETA],
  [
    'tarjeta-internacional',
    'Tarjeta Internacional',
    'tarjetas',
    CONCEPTOS_TARJETA,
  ],
  ['tarjeta-nacional', 'Tarjeta Nacional', 'tarjetas', CONCEPTOS_TARJETA],
  [
    'paquete-previsional',
    'Paquete Previsional',
    'paquetes',
    CONCEPTOS_PAQUETE_PREVISIONAL,
  ],
  ['paquete-black', 'Paquete Black/Signature', 'paquetes', CONCEPTOS_PAQUETE],
  ['paquete-platinum', 'Paquete Platinum', 'paquetes', CONCEPTOS_PAQUETE],
  ['paquete-gold', 'Paquete Gold', 'paquetes', CONCEPTOS_PAQUETE],
  ['paquete-basico', 'Paquete Básico', 'paquetes', CONCEPTOS_PAQUETE],
].map(([id, nombre, categoria, conceptos], indice) => ({
  categoriaBcra: indice + 1,
  id,
  nombre,
  categoria,
  conceptos,
}))

export const CATEGORIAS_BCRA = PRODUCTOS.map(p => p.categoriaBcra)

function aNumero(texto) {
  return Number(texto.replace(/\./g, '').replace(',', '.'))
}

/**
 * "$ 1.234,50" → ARS; "U$S 9,00" → USD; "N/A" → null.
 * Un formato desconocido es un error: publicarlo como null ocultaría un costo.
 *
 * @returns {{ moneda: 'ARS'|'USD', monto: number }|null}
 */
export function parsearImporte(texto) {
  const limpio = String(texto ?? '').trim()

  if (/^N\/?A$/i.test(limpio)) return null

  const partes = limpio.match(/^(U\$S|\$)\s*(\d[\d.]*(?:,\d+)?)$/)

  if (!partes) throw new Error(`Importe BCRA no reconocido: "${limpio}"`)

  return {
    moneda: partes[1] === 'U$S' ? 'USD' : 'ARS',
    monto: aNumero(partes[2]),
  }
}

/** "243,59%" → 2.4359 */
export function parsearTea(texto) {
  const partes = String(texto ?? '')
    .trim()
    .match(/^(\d[\d.]*(?:,\d+)?)\s*%$/)

  return partes ? Number((aNumero(partes[1]) / 100).toFixed(6)) : null
}

function limpiarTexto(texto) {
  return (
    String(texto ?? '')
      .replace(/\s+/g, ' ')
      .trim() || null
  )
}

/** Descarta marcadores de vacío del BCRA: "NAN.", "N/A", "-", ".". */
export function limpiarObservacion(texto) {
  const limpio = limpiarTexto(texto)

  return /^(?:nan|n\/?a|-+)?\s*\.*$/i.test(limpio ?? '') ? null : limpio
}

function parsearConceptos(fila, columnas) {
  const conceptos = {}

  for (const [clave, columna] of Object.entries(columnas)) {
    const importe = parsearImporte(fila[columna])

    // Solo el cajero en el exterior se informa en pesos o en dólares.
    if (clave === 'cajeroExterior') {
      conceptos.cajeroExterior =
        importe?.moneda === 'ARS' ? importe.monto : null
      conceptos.cajeroExteriorUsd =
        importe?.moneda === 'USD' ? importe.monto : null
      continue
    }

    if (importe?.moneda === 'USD') {
      throw new Error(`Importe en dólares inesperado en "${columna}"`)
    }

    conceptos[clave] = importe?.monto ?? null
  }

  return conceptos
}

/**
 * @param {Record<number, any>} respuestas Respuesta del BCRA por categoría.
 * @param {any} [textos] Respuesta del endpoint de textos (observaciones extra).
 */
export function parsearComisionesBancos(respuestas, textos = null) {
  const observacionesExtra = textos?.data?.observaciones ?? {}
  const comisiones = []
  let fecha = null

  for (const producto of PRODUCTOS) {
    const datos = respuestas[producto.categoriaBcra]?.data

    if (!Array.isArray(datos?.entidades) || datos.entidades.length === 0) {
      throw new Error(`Sin entidades para "${producto.id}"`)
    }

    if (!datos.fecha?.original || !datos.fecha?.periodo) {
      throw new Error(`Sin fecha para "${producto.id}"`)
    }

    fecha ??= datos.fecha

    if (datos.fecha.periodo !== fecha.periodo) {
      throw new Error(`Período distinto en "${producto.id}"`)
    }

    for (const fila of datos.entidades) {
      const codigoEntidad = String(fila.cd_entidad)
      const entidad = limpiarTexto(
        fila['Denominación de la Entidad'] ?? fila.DenominacionEntidad,
      )
      const extras = (observacionesExtra[producto.categoriaBcra] ?? [])
        .filter(extra => limpiarTexto(extra.entidad) === entidad)
        .map(extra => limpiarObservacion(extra.texto))

      comisiones.push({
        codigoEntidad,
        entidad,
        ...datosEntidadBancaria(codigoEntidad, entidad),
        producto: producto.id,
        conceptos: parsearConceptos(fila, producto.conceptos),
        tea: parsearTea(fila['Tasa efectiva anual']),
        observaciones:
          [limpiarObservacion(fila.Observaciones), ...extras]
            .filter(Boolean)
            .join(' ') || null,
      })
    }
  }

  return {
    fechaInformacion: fecha.original,
    periodo: fecha.periodo,
    enlace: URL_COMISIONES_BCRA,
    productos: PRODUCTOS.map(({ id, nombre, categoria }) => ({
      id,
      nombre,
      categoria,
    })),
    comisiones,
  }
}

async function obtenerJson(url) {
  const { data } = await axios.get(url, {
    timeout: 60000,
    headers: {
      Accept: 'application/json',
      'User-Agent':
        'Mozilla/5.0 (compatible; ArgentinaDatos/1.0; +https://argentinadatos.com)',
    },
  })

  return data
}

/** Lanza un error si falta alguna categoría: nunca devuelve datos parciales. */
export async function extraerComisionesBancos() {
  const [textos, ...respuestas] = await Promise.all([
    obtenerJson(URL_TEXTOS).catch(error => {
      logError(log, error)
      return null
    }),
    ...CATEGORIAS_BCRA.map(categoria => obtenerJson(URL_DATOS + categoria)),
  ])

  return parsearComisionesBancos(
    Object.fromEntries(CATEGORIAS_BCRA.map((c, i) => [c, respuestas[i]])),
    textos,
  )
}
