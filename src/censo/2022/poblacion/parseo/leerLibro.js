import * as XLSX from 'xlsx'
import { claveCelda } from '@/censo/2022/poblacion/parseo/valores.js'

const HOJAS_IGNORADAS = new Set(['caratula', 'indice'])

export function leerHojasCuadro(buffer) {
  const libro = XLSX.read(buffer, { type: 'buffer' })
  const hojas = []

  for (const nombre of libro.SheetNames) {
    if (HOJAS_IGNORADAS.has(claveCelda(nombre))) continue
    if (claveCelda(nombre).includes('bis')) continue

    hojas.push({
      hoja: nombre,
      filas: XLSX.utils.sheet_to_json(libro.Sheets[nombre], {
        header: 1,
        raw: true,
        defval: null,
      }),
    })
  }

  return hojas
}
