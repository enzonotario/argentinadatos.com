import {
  claveCelda,
  filaTotal,
  leerHojasCuadro,
  nombreDepartamentoDesdeTitulo,
  parsearEnteroCenso,
  tituloHoja,
} from '@/censo/2022/hogares/parseo/hojas.js'

export function parsearHojaAgua(filas) {
  const totalFila = filaTotal(filas)
  const red = filas.find(fila =>
    claveCelda(fila?.[0]).startsWith('red publica'),
  )
  if (!red) {
    throw new Error('Water table is missing the Red pública row')
  }

  const total = parsearEnteroCenso(totalFila[1])
  const aguaRed = parsearEnteroCenso(red[1])
  if (aguaRed > total) {
    throw new Error(
      `Water network count ${aguaRed} exceeds households ${total}`,
    )
  }

  return {
    titulo: tituloHoja(filas),
    total,
    indicadores: { 'agua-red': aguaRed },
  }
}

export function parsearLibroAgua(buffer) {
  const hojas = leerHojasCuadro(buffer).map(item => {
    const parseada = parsearHojaAgua(item.filas)
    return {
      hoja: item.hoja,
      ...parseada,
      departamento: nombreDepartamentoDesdeTitulo(parseada.titulo),
    }
  })

  const jurisdiccion = hojas.find(hoja => !hoja.departamento)
  const departamentos = hojas.filter(hoja => hoja.departamento)
  if (!jurisdiccion) {
    throw new Error('Water workbook is missing the jurisdiction total sheet')
  }

  return { jurisdiccion, departamentos }
}
