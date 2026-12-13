/**
 * Indica si el rendimiento en USD (o saldo en dólares de la app) se puede
 * retirar a una cuenta bancaria en USD de la misma titularidad.
 *
 * Curado a mano: las billeteras/exchanges crypto suelen limitar el saldo
 * al uso dentro de la plataforma. Default false si la entidad no está listada.
 *
 * @type {Readonly<Record<string, boolean>>}
 */
export const RETIRO_USD_BANCARIO_POR_ENTIDAD = Object.freeze({
  nexo: false,
  fiwind: false,
  letsbit: false,
  belo: false,
  lemoncash: false,
  ripio: false,
  satoshitango: false,
  lucamoney: false,
  decrypto: false,
  vesseo: false,
  lunefi: false,
  berry: false,
  prex: false,
  youhodler: false,
})

/**
 * @param {string} entidad
 * @returns {boolean}
 */
export function getRetiroUsdBancario(entidad) {
  if (!entidad) return false
  const key = String(entidad).toLowerCase()
  return RETIRO_USD_BANCARIO_POR_ENTIDAD[key] ?? false
}
