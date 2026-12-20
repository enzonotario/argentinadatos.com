import { leerHojasCuadro } from '@/censo/2022/poblacion/parseo/leerLibro.js'
import {
  claveCelda,
  nombreDepartamentoDesdeTitulo,
  parsearEnteroCero,
  parsearEnteroOpcional,
  textoCelda,
  tituloHoja,
} from '@/censo/2022/poblacion/parseo/valores.js'

function grupoEdad(etiqueta) {
  const clave = claveCelda(etiqueta)
  if (!clave) return null
  if (clave === 'total' || /^\d+$/.test(clave)) return null
  if (clave === '100 y mas' || clave === '100 y más') return 100

  const rango = textoCelda(etiqueta).match(/^(\d+)\s*-\s*(\d+)$/)
  if (!rango) return null
  return Number.parseInt(rango[1], 10)
}

export function parsearHojaEdad(filas) {
  const grupos = {
    poblacion0a14: 0,
    poblacion15a64: 0,
    poblacion65ymas: 0,
  }
  let total = null

  for (const fila of filas) {
    const etiqueta = textoCelda(fila?.[0])
    if (claveCelda(etiqueta) === 'total' && total == null) {
      total = parsearEnteroOpcional(fila?.[1])
      continue
    }

    const inicio = grupoEdad(etiqueta)
    if (inicio == null) continue

    const cantidad = parsearEnteroCero(fila?.[1])
    if (inicio <= 10) grupos.poblacion0a14 += cantidad
    else if (inicio <= 60) grupos.poblacion15a64 += cantidad
    else grupos.poblacion65ymas += cantidad
  }

  if (total == null) {
    throw new Error('Age table is missing the Total row')
  }

  const suma =
    grupos.poblacion0a14 + grupos.poblacion15a64 + grupos.poblacion65ymas
  if (suma !== total) {
    throw new Error(`Age groups ${suma} do not match age-table total ${total}`)
  }

  return {
    titulo: tituloHoja(filas),
    total,
    ...grupos,
  }
}

export function parsearLibroEdad(buffer) {
  const hojas = leerHojasCuadro(buffer).map(item => {
    const parseada = parsearHojaEdad(item.filas)
    return {
      hoja: item.hoja,
      ...parseada,
      departamento: nombreDepartamentoDesdeTitulo(parseada.titulo),
    }
  })

  const jurisdiccion = hojas.find(hoja => !hoja.departamento)
  const departamentos = hojas.filter(hoja => hoja.departamento)
  if (!jurisdiccion) {
    throw new Error('Age workbook is missing the jurisdiction total sheet')
  }

  return { jurisdiccion, departamentos }
}
