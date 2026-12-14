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
 * @typedef {{
 *   entidad: string,
 *   nombre: string,
 *   mcp: true,
 *   estado: EstadoMcp,
 *   fuente: string,
 *   fechaFuente: string,
 * }} ProveedorMcp
 */

/** @type {ReadonlyArray<Readonly<ProveedorMcp>>} */
export const PROVEEDORES_MCP = Object.freeze(
  [
    { entidad: 'ripio', nombre: 'Ripio', estado: 'produccion' },
    { entidad: 'wallbit', nombre: 'Wallbit', estado: 'produccion' },
    { entidad: 'iol', nombre: 'InvertirOnline', estado: 'produccion' },
    { entidad: 'nuez', nombre: 'Nuez', estado: 'produccion' },
    {
      entidad: 'cresium',
      nombre: 'Cresium',
      estado: 'produccion',
      fuente: 'https://glama.ai/mcp/servers/j28jde7qff',
      fechaFuente: '2026-12-14',
    },
    { entidad: 'belo', nombre: 'Belo', estado: 'beta' },
    { entidad: 'uala', nombre: 'Ualá', estado: 'beta' },
  ].map(proveedor =>
    Object.freeze({
      fuente: FUENTE_TWEET_FERMINRP,
      fechaFuente: FECHA_FUENTE_TWEET_FERMINRP,
      ...proveedor,
      mcp: true,
    }),
  ),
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
