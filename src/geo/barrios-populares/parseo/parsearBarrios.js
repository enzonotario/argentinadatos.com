export function parsearCsvBarrios(texto) {
  const lineas = String(texto || '')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter(linea => linea.trim())
  if (lineas.length < 2) throw new Error('RENABAP CSV is empty')

  const encabezado = partirCsv(lineas[0])
  const indice = Object.fromEntries(encabezado.map((nombre, i) => [nombre, i]))
  for (const campo of [
    'id_renabap',
    'nombre_barrio',
    'provincia',
    'departamento',
    'cantidad_familias_aproximada',
  ]) {
    if (indice[campo] == null) {
      throw new Error(`RENABAP CSV is missing column ${campo}`)
    }
  }

  return lineas.slice(1).map(linea => {
    const celdas = partirCsv(linea)
    return {
      id: String(celdas[indice.id_renabap] || '').trim(),
      nombre: String(celdas[indice.nombre_barrio] || '').trim(),
      provincia: String(celdas[indice.provincia] || '').trim(),
      departamento: String(celdas[indice.departamento] || '').trim(),
      familias: Number.parseInt(
        String(celdas[indice.cantidad_familias_aproximada] || '0').trim(),
        10,
      ),
    }
  })
}

function partirCsv(linea) {
  const celdas = []
  let actual = ''
  let entreComillas = false

  for (let i = 0; i < linea.length; i++) {
    const ch = linea[i]
    if (ch === '"') {
      if (entreComillas && linea[i + 1] === '"') {
        actual += '"'
        i++
      } else {
        entreComillas = !entreComillas
      }
      continue
    }
    if (ch === ',' && !entreComillas) {
      celdas.push(actual)
      actual = ''
      continue
    }
    actual += ch
  }
  celdas.push(actual)
  return celdas
}

export function indexarGeojsonBarrios(geojson) {
  const porId = new Map()
  for (const feature of geojson?.features || []) {
    const props = feature.properties || {}
    const id = String(props.id_renabap ?? '').trim()
    if (!id) continue
    porId.set(id, feature)
  }
  return porId
}
