import { leerHojasCuadro } from '@/censo/2022/poblacion/parseo/leerLibro.js'
import {
  claveCelda,
  nombreDepartamentoDesdeTitulo,
  parsearEnteroOpcional,
  tituloHoja,
} from '@/censo/2022/poblacion/parseo/valores.js'

function filaPorSexo(filas, prefijo) {
  const fila = filas.find(item => claveCelda(item?.[0]).startsWith(prefijo))
  if (!fila) {
    throw new Error(`Sex table is missing the ${prefijo} row`)
  }
  return fila
}

export function parsearHojaSexo(filas) {
  const total = filaPorSexo(filas, 'total')
  const mujeres = filaPorSexo(filas, 'mujer')
  const varones = filaPorSexo(filas, 'varon')

  return {
    titulo: tituloHoja(filas),
    poblacion: parsearEnteroOpcional(total[1]),
    mujeres: parsearEnteroOpcional(mujeres[1]),
    varones: parsearEnteroOpcional(varones[1]),
  }
}

export function parsearLibroSexo(buffer) {
  const hojas = leerHojasCuadro(buffer).map(item => {
    const parseada = parsearHojaSexo(item.filas)
    return {
      hoja: item.hoja,
      ...parseada,
      departamento: nombreDepartamentoDesdeTitulo(parseada.titulo),
    }
  })

  const jurisdiccion = hojas.find(hoja => !hoja.departamento)
  const departamentos = hojas.filter(hoja => hoja.departamento)
  if (!jurisdiccion) {
    throw new Error('Sex workbook is missing the jurisdiction total sheet')
  }

  return { jurisdiccion, departamentos }
}
