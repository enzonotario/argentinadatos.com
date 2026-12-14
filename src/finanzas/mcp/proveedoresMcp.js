/**
 * Proveedores financieros (bancos, billeteras, ALyCs) que ofrecen un servidor
 * MCP / API para agentes de IA.
 *
 * Curado a mano. `estado`: 'produccion' (disponible al público) o 'beta'
 * (testing cerrado). `entidad` usa los mismos slugs que el resto de la API
 * (rendimientos, remesas, cobros, cuentas remuneradas) cuando existen.
 */
const FUENTE_TWEET_FERMINRP =
  'https://x.com/ferminrp/status/2132163162380100041'
const FECHA_FUENTE_TWEET_FERMINRP = '2026-12-13'

/**
 * @typedef {'produccion' | 'beta'} EstadoMcp
 * @typedef {'abierto' | 'cerrado'} AccesoMcp
 * @typedef {{
 *   entidad: string,
 *   nombre: string,
 *   mcp: true,
 *   estado: EstadoMcp,
 *   acceso?: AccesoMcp,
 *   fuente: string,
 *   fechaFuente: string,
 *   nota?: string,
 * }} ProveedorMcp
 */

/**
 * @param {{
 *   entidad: string,
 *   nombre: string,
 *   estado: EstadoMcp,
 *   acceso?: AccesoMcp,
 *   fuente?: string,
 *   fechaFuente?: string,
 *   nota?: string,
 * }} proveedor
 * @returns {Readonly<ProveedorMcp>}
 */
function congelarProveedorMcp(proveedor) {
  /** @type {ProveedorMcp} */
  const item = {
    entidad: proveedor.entidad,
    nombre: proveedor.nombre,
    estado: proveedor.estado,
  }
  if (proveedor.acceso) {
    item.acceso = proveedor.acceso
  }
  item.mcp = true
  item.fuente = proveedor.fuente ?? FUENTE_TWEET_FERMINRP
  item.fechaFuente = proveedor.fechaFuente ?? FECHA_FUENTE_TWEET_FERMINRP
  if (proveedor.nota) {
    item.nota = proveedor.nota
  }
  return Object.freeze(item)
}

/** @type {ReadonlyArray<Readonly<ProveedorMcp>>} */
export const PROVEEDORES_MCP = Object.freeze(
  [
    {
      entidad: 'ripio',
      nombre: 'Ripio',
      estado: 'produccion',
      fuente: 'https://apidocs.ripio.com/static/mcp/overview',
      fechaFuente: '2026-12-14',
    },
    {
      entidad: 'wallbit',
      nombre: 'Wallbit',
      estado: 'produccion',
      fuente: FUENTE_TWEET_FERMINRP,
      fechaFuente: FECHA_FUENTE_TWEET_FERMINRP,
    },
    {
      entidad: 'iol',
      nombre: 'InvertirOnline',
      estado: 'produccion',
      fuente: 'https://mcp.invertironline.com/documentacion-tecnica',
      fechaFuente: '2026-12-14',
    },
    {
      entidad: 'nuez',
      nombre: 'Nuez App',
      estado: 'beta',
      acceso: 'abierto',
      fuente: 'https://docs.nuez.app/mcp/setup/',
      fechaFuente: '2026-12-14',
    },
    {
      entidad: 'cresium',
      nombre: 'Cresium',
      estado: 'produccion',
      fuente: 'https://docs.cresium.com/servidor-mcp',
      fechaFuente: '2026-12-14',
    },
    {
      entidad: 'belo',
      nombre: 'Belo',
      estado: 'beta',
      acceso: 'cerrado',
      fuente: 'https://www.belo.app/agentic',
      fechaFuente: '2026-12-14',
    },
    {
      entidad: 'uala',
      nombre: 'Ualá',
      estado: 'produccion',
      fuente: 'https://mcp.uala.bank/terms',
      fechaFuente: '2026-12-14',
    },
    {
      entidad: 'mercado-pago',
      nombre: 'Mercado Pago',
      estado: 'produccion',
      fuente:
        'https://www.mercadopago.com.ar/developers/es/docs/mcp-server/overview',
      fechaFuente: '2026-12-14',
      nota: 'MCP para desarrolladores/integradores; no opera la billetera del usuario',
    },
    {
      entidad: 'talo',
      nombre: 'Talo Pay',
      estado: 'produccion',
      fuente: 'https://talo.com.ar/mcps/talo',
      fechaFuente: '2026-12-14',
    },
    {
      entidad: 'global66',
      nombre: 'Global66',
      estado: 'produccion',
      fuente: 'https://documents-b2b.global66.com/mcp/overview/',
      fechaFuente: '2026-12-14',
    },
    {
      entidad: 'wise',
      nombre: 'Wise',
      estado: 'produccion',
      fuente: 'https://docs.wise.com/mcp/wise-mcp',
      fechaFuente: '2026-12-14',
    },
    {
      entidad: 'payoneer',
      nombre: 'Payoneer',
      estado: 'produccion',
      fuente: 'https://www.payoneer.com/developers-docs/mcp/',
      fechaFuente: '2026-12-14',
    },
  ].map(congelarProveedorMcp),
)

/**
 * @param {string} entidad
 * @returns {Readonly<ProveedorMcp> | null}
 */
export function getProveedorMcp(entidad) {
  if (!entidad) return null
  const key = String(entidad).toLowerCase()
  return PROVEEDORES_MCP.find(p => p.entidad === key) ?? null
}
