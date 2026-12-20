function areaAnillo(anillo) {
  let area = 0
  for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
    area += anillo[j][0] * anillo[i][1] - anillo[i][0] * anillo[j][1]
  }
  return area / 2
}

function centroideAnillo(anillo) {
  let area = 0
  let cx = 0
  let cy = 0

  for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
    const cruz = anillo[j][0] * anillo[i][1] - anillo[i][0] * anillo[j][1]
    area += cruz
    cx += (anillo[j][0] + anillo[i][0]) * cruz
    cy += (anillo[j][1] + anillo[i][1]) * cruz
  }

  if (Math.abs(area) < 1e-18) {
    const lon =
      anillo.reduce((suma, punto) => suma + punto[0], 0) / anillo.length
    const lat =
      anillo.reduce((suma, punto) => suma + punto[1], 0) / anillo.length
    return { lon, lat, area: 0 }
  }

  return { lon: cx / (3 * area), lat: cy / (3 * area), area: area / 2 }
}

function poligonosDe(geometria) {
  if (!geometria) return []
  if (geometria.type === 'Polygon') return [geometria.coordinates]
  if (geometria.type === 'MultiPolygon') return geometria.coordinates || []
  return []
}

export function centroideGeometria(geometria) {
  const poligonos = poligonosDe(geometria)
  let mejor = null

  for (const poligono of poligonos) {
    const exterior = poligono?.[0]
    if (!exterior?.length) continue
    const centro = centroideAnillo(exterior)
    if (!mejor || Math.abs(centro.area) > Math.abs(mejor.area)) {
      mejor = centro
    }
  }

  if (!mejor) return null
  return {
    lon: Math.round(mejor.lon * 1e5) / 1e5,
    lat: Math.round(mejor.lat * 1e5) / 1e5,
  }
}

function puntoEnAnillo(lon, lat, anillo) {
  let dentro = false
  for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
    const xi = anillo[i][0]
    const yi = anillo[i][1]
    const xj = anillo[j][0]
    const yj = anillo[j][1]
    const cruza =
      yi > lat !== yj > lat &&
      lon < ((xj - xi) * (lat - yi)) / (yj - yi + 0.0) + xi
    if (cruza) dentro = !dentro
  }
  return dentro
}

function puntoEnPoligono(lon, lat, poligono) {
  if (!poligono?.[0] || !puntoEnAnillo(lon, lat, poligono[0])) return false
  for (let i = 1; i < poligono.length; i++) {
    if (puntoEnAnillo(lon, lat, poligono[i])) return false
  }
  return true
}

export function puntoEnGeometria(lon, lat, geometria) {
  return poligonosDe(geometria).some(poligono =>
    puntoEnPoligono(lon, lat, poligono),
  )
}

export function departamentoPorPunto(lon, lat, departamentosGeojson) {
  for (const feature of departamentosGeojson?.features || []) {
    if (puntoEnGeometria(lon, lat, feature.geometry)) {
      return feature.properties
    }
  }
  return null
}

export { areaAnillo }
