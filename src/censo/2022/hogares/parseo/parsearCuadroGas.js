import {
  claveCelda,
  leerHojasCuadro,
  parsearEnteroCenso,
  textoCelda,
} from '@/censo/2022/hogares/parseo/hojas.js'

function mapaColumnas(filas) {
  const filaCombustible = filas.find(fila =>
    (fila || []).some(celda => claveCelda(celda) === 'gas de red'),
  )
  if (!filaCombustible) {
    throw new Error('Fuel table is missing the Gas de red column')
  }

  const gas = filaCombustible.findIndex(
    celda => claveCelda(celda) === 'gas de red',
  )
  const encabezado = filas.find(fila =>
    (fila || []).some(celda =>
      claveCelda(celda).startsWith('total de hogares'),
    ),
  )
  const total = encabezado
    ? encabezado.findIndex(celda =>
        claveCelda(celda).startsWith('total de hogares'),
      )
    : 2

  return { total, gas }
}

function codigoDepartamento(valor) {
  const texto = textoCelda(valor)
  if (/^\d{5}$/.test(texto)) return texto
  if (/^\d{1,2}$/.test(texto)) return texto.padStart(2, '0')
  return null
}

export function parsearHojaGas(filas) {
  const columnas = mapaColumnas(filas)
  const departamentos = []
  let jurisdiccion = null

  for (const fila of filas) {
    const codigo = codigoDepartamento(fila?.[0])
    const nombre = textoCelda(fila?.[1])
    if (!nombre || claveCelda(nombre).includes('partidos de buenos aires')) {
      continue
    }

    const total = parsearEnteroCenso(fila[columnas.total])
    const gasConfidencial = textoCelda(fila[columnas.gas]) === '///'
    const gasRed = gasConfidencial ? 0 : parsearEnteroCenso(fila[columnas.gas])
    if (!total && !gasRed && !gasConfidencial) continue
    if (gasRed > total) {
      throw new Error(`Gas network count ${gasRed} exceeds households ${total}`)
    }

    const registro = {
      codigo,
      nombre,
      total,
      indicadores: { 'gas-red': gasRed },
      confidencial: gasConfidencial,
    }

    if (codigo && codigo.length === 5) {
      departamentos.push(registro)
      continue
    }

    if (
      !jurisdiccion &&
      (claveCelda(nombre) === 'total' || codigo?.length === 2)
    ) {
      jurisdiccion = registro
    }
  }

  if (!jurisdiccion) {
    const totalFila = filas.find(fila => claveCelda(fila?.[1]) === 'total')
    if (totalFila) {
      jurisdiccion = {
        codigo: null,
        nombre: 'Total',
        total: parsearEnteroCenso(totalFila[columnas.total]),
        indicadores: {
          'gas-red': parsearEnteroCenso(totalFila[columnas.gas]),
        },
      }
    }
  }

  if (!jurisdiccion) {
    throw new Error('Fuel table is missing the jurisdiction total row')
  }

  imputarGasConfidencial(jurisdiccion, departamentos)

  return { jurisdiccion, departamentos }
}

function imputarGasConfidencial(jurisdiccion, departamentos) {
  const confidenciales = departamentos.filter(item => item.confidencial)
  if (!confidenciales.length) return

  const publicados = departamentos.reduce(
    (suma, item) => suma + item.indicadores['gas-red'],
    0,
  )
  const residual = jurisdiccion.indicadores['gas-red'] - publicados
  if (residual < 0 || residual > confidenciales.length * 3) {
    throw new Error(
      `Cannot recover confidential gas-red counts; residual ${residual}`,
    )
  }

  if (confidenciales.length === 1) {
    confidenciales[0].indicadores['gas-red'] = residual
    return
  }

  throw new Error('Multiple confidential gas-red department counts')
}

export function parsearLibroGas(buffer) {
  const hojas = leerHojasCuadro(buffer)
  if (!hojas.length) throw new Error('Fuel workbook has no data sheets')
  return parsearHojaGas(hojas[0].filas)
}

export function parsearLibroGasNacional(buffer) {
  return parsearLibroGas(buffer)
}
