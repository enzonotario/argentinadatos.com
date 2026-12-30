const FACTORES = { $: 1, 'miles de $': 1000, 'millones de $': 1000000 }

// Los códigos 80000xx son índices, salvo los importes que se listan acá.
const INDICES_MONETARIOS = new Set(['8000002', '8000003', '8000004', '8000005'])
const POR_ACCION = new Set(['8000000', '8000001'])

export function factorUnidad(unidad) {
  const clave = String(unidad ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
  return FACTORES[clave] ?? null
}

export function tipoCuenta(codigo) {
  if (POR_ACCION.has(codigo)) return 'por_accion'
  if (/^8/.test(codigo) && !INDICES_MONETARIOS.has(codigo)) return 'indice'
  return 'monto'
}

/**
 * Algunas presentaciones usan puntos de miles y pierden la coma decimal:
 * "1.502.34600" es 1.502.346,00 y "569.70700" es 569.707,00.
 */
export function usaPuntosDeMiles(valores) {
  return valores.some(valor =>
    /^\(?-?\d{1,3}\.\d{3}(\.\d{3}|00\)?$)/.test(valor.trim()),
  )
}

export function parsearNumero(valor, puntosDeMiles = false) {
  const texto = String(valor ?? '')
    .replace(/[\s"$%]+/g, '')
    .replace(/^\((.*)\)$/, '-$1')
    .replace(/(\d)\.$/, '$1')
  if (!texto) return null
  if (/^-[.,]?$/.test(texto)) return 0
  if (/^-?\d+([.,]\d+)?E\+?\d+$/i.test(texto)) {
    return Number(texto.replace(',', '.'))
  }
  if (/^-?\d{1,3}(,\d{3}){2,}(\.\d+)?$|^-?\d{1,3}(,\d{3})+\.\d+$/.test(texto)) {
    return Number(texto.replaceAll(',', ''))
  }

  if (/^-?\d{1,3}(\.\d{3})*,\d+$/.test(texto) || /^-?\d+,\d+$/.test(texto)) {
    return Number(texto.replaceAll('.', '').replace(',', '.'))
  }
  if (puntosDeMiles || /\..*\./.test(texto)) {
    if (/^-?\d{1,3}(\.\d{3})+$/.test(texto)) {
      return Number(texto.replaceAll('.', ''))
    }
    if (/^-?\d{1,3}(\.\d{3})*\.\d{5}$/.test(texto)) {
      const digitos = texto.replaceAll('.', '')
      return Number(`${digitos.slice(0, -2)}.${digitos.slice(-2)}`)
    }
  }
  return /^-?\d+(\.\d+)?$/.test(texto) ? Number(texto) : null
}

export function normalizarMonto(numero, factor) {
  if (numero === null || factor === null) return null
  return Math.round(numero * factor * 100) / 100
}
