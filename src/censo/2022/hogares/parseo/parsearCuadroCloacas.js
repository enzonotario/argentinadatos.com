import {
  claveCelda,
  filaTotal,
  leerHojasCuadro,
  nombreDepartamentoDesdeTitulo,
  parsearEnteroCenso,
  tituloHoja,
} from '@/censo/2022/hogares/parseo/hojas.js'

export function parsearHojaCloacas(filas) {
  const totalFila = filaTotal(filas)
  const red = filas.find(
    fila =>
      claveCelda(fila?.[0]).startsWith('a red publica') &&
      claveCelda(fila?.[1]) === 'total',
  )
  if (!red) {
    throw new Error('Sewer table is missing the A red pública (cloaca) row')
  }

  const total = parsearEnteroCenso(totalFila[2])
  const cloacas = parsearEnteroCenso(red[2])
  if (cloacas > total) {
    throw new Error(`Sewer count ${cloacas} exceeds households ${total}`)
  }

  return {
    titulo: tituloHoja(filas),
    total,
    indicadores: { cloacas },
  }
}

export function parsearLibroCloacas(buffer) {
  const hojas = leerHojasCuadro(buffer).map(item => {
    const parseada = parsearHojaCloacas(item.filas)
    return {
      hoja: item.hoja,
      ...parseada,
      departamento: nombreDepartamentoDesdeTitulo(parseada.titulo),
    }
  })

  const jurisdiccion = hojas.find(hoja => !hoja.departamento)
  const departamentos = hojas.filter(hoja => hoja.departamento)
  if (!jurisdiccion) {
    throw new Error('Sewer workbook is missing the jurisdiction total sheet')
  }

  return { jurisdiccion, departamentos }
}
