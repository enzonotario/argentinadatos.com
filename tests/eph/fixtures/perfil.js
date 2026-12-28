import fs from 'node:fs'
import * as XLSX from 'xlsx'

const hojas = JSON.parse(
  fs.readFileSync(new URL('./perfil.json', import.meta.url), 'utf8'),
)

// Rebuilds a two-period version of the real INDEC workbook layout.
export function hojasPerfilFixture() {
  const resultado = {}
  for (const [nombre, hoja] of Object.entries(hojas)) {
    resultado[nombre] = [
      [`${nombre.trim()} Total 31 aglomerados urbanos`],
      [],
      ['Indicador', 'Total 31 aglomerados urbanos'],
      [null, `${hoja.anio}\t\t`, null, 'Año 2026'],
      [null, hoja.trimestre, null, '3° trimestre*'],
      ...hoja.filas.map(([etiqueta, antes, ahora]) =>
        antes === undefined ? [etiqueta] : [etiqueta, antes, 0, ahora],
      ),
    ]
  }
  return resultado
}

export function libroPerfilFixture(editar) {
  const contenido = hojasPerfilFixture()
  editar?.(contenido)
  const libro = XLSX.utils.book_new()
  for (const [nombre, filas] of Object.entries(contenido)) {
    XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet(filas), nombre)
  }
  return XLSX.write(libro, { type: 'buffer', bookType: 'xlsx' })
}
