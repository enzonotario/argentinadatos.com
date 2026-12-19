// SNIC department codes that differ from Georef / INDEC ids.
// Apply only to SNIC codes. INDEC CABA 02007 is already Comuna 1.
export const ALIAS_SNIC_A_GEOREF = {
  '02001': '02007',
  '02002': '02014',
  '02003': '02021',
  '02004': '02028',
  '02005': '02035',
  '02006': '02042',
  '02007': '02049',
  '02008': '02056',
  '02009': '02063',
  '02010': '02070',
  '02011': '02077',
  '02012': '02084',
  '02013': '02091',
  '02014': '02098',
  '02015': '02105',
  '06058': '06658',
  '06217': '06218',
  94007: '94008',
  94014: '94015',
}

export function normalizarCodigoDepartamento(codigo) {
  const crudo = String(codigo ?? '').trim()
  if (!crudo || crudo.toUpperCase() === 'NA') return null
  if (/^\d+$/.test(crudo) && crudo.length < 5) {
    return crudo.padStart(5, '0')
  }
  return crudo
}

export function aliasDepartamentoSnic(codigo) {
  const normalizado = normalizarCodigoDepartamento(codigo)
  if (!normalizado) return null
  return ALIAS_SNIC_A_GEOREF[normalizado] || normalizado
}

export function esDepartamentoSinDeterminar(codigo) {
  const normalizado = normalizarCodigoDepartamento(codigo)
  return Boolean(
    normalizado && /^\d{5}$/.test(normalizado) && normalizado.endsWith('999'),
  )
}

export function esCodigoNoGeografico(codigo) {
  const normalizado = normalizarCodigoDepartamento(codigo)
  if (!normalizado) return true
  if (esDepartamentoSinDeterminar(normalizado)) return true
  if (normalizado === '2699926') return true
  if (!/^\d{5}$/.test(normalizado)) return true
  return false
}

// INDEC / Georef province ids: CABA plus the 23 provinces.
export const IDS_PROVINCIAS = new Set([
  '02',
  '06',
  '10',
  '14',
  '18',
  '22',
  '26',
  '30',
  '34',
  '38',
  '42',
  '46',
  '50',
  '54',
  '58',
  '62',
  '66',
  '70',
  '74',
  '78',
  '82',
  '86',
  '90',
  '94',
])

export function provinciaIdDesdeDepartamento(codigo) {
  const normalizado = normalizarCodigoDepartamento(codigo)
  if (!normalizado || normalizado.length < 2) return null
  return normalizado.slice(0, 2)
}

export function provinciaIdValidaDesdeDepartamento(codigo) {
  const provinciaId = provinciaIdDesdeDepartamento(codigo)
  if (!provinciaId || !IDS_PROVINCIAS.has(provinciaId)) return null
  return provinciaId
}
