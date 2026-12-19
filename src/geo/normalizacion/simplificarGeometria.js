const DECIMALES_DEFAULT = 5

export function cuantizarCoordenada(valor, decimales = DECIMALES_DEFAULT) {
  const factor = 10 ** decimales
  return Math.round(Number(valor) * factor) / factor
}

function distanciaPerpendicular(punto, inicio, fin) {
  const [x, y] = punto
  const [x1, y1] = inicio
  const [x2, y2] = fin
  const dx = x2 - x1
  const dy = y2 - y1

  if (dx === 0 && dy === 0) {
    return Math.hypot(x - x1, y - y1)
  }

  const t = ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)
  const proyX = x1 + t * dx
  const proyY = y1 + t * dy
  return Math.hypot(x - proyX, y - proyY)
}

export function douglasPeucker(puntos, epsilon) {
  if (puntos.length <= 2) return puntos.slice()

  let maxDist = 0
  let indice = 0
  const ultimo = puntos.length - 1

  for (let i = 1; i < ultimo; i++) {
    const dist = distanciaPerpendicular(puntos[i], puntos[0], puntos[ultimo])
    if (dist > maxDist) {
      indice = i
      maxDist = dist
    }
  }

  if (maxDist > epsilon) {
    const izquierda = douglasPeucker(puntos.slice(0, indice + 1), epsilon)
    const derecha = douglasPeucker(puntos.slice(indice), epsilon)
    return izquierda.slice(0, -1).concat(derecha)
  }

  return [puntos[0], puntos[ultimo]]
}

function mismaPosicion(a, b) {
  return a[0] === b[0] && a[1] === b[1]
}

function deduplicarAnillo(anillo) {
  const salida = []
  for (const punto of anillo) {
    if (!salida.length || !mismaPosicion(salida[salida.length - 1], punto)) {
      salida.push(punto)
    }
  }

  if (
    salida.length >= 2 &&
    !mismaPosicion(salida[0], salida[salida.length - 1])
  ) {
    salida.push(salida[0].slice())
  }

  return salida
}

function simplificarAnillo(anillo, epsilon, decimales) {
  const cuantizado = anillo.map(([x, y]) => [
    cuantizarCoordenada(x, decimales),
    cuantizarCoordenada(y, decimales),
  ])
  const cerrado = deduplicarAnillo(cuantizado)

  if (epsilon <= 0 || cerrado.length <= 4) {
    return cerrado
  }

  const abierto = cerrado.slice(0, -1)
  const simplificado = douglasPeucker(abierto, epsilon)
  if (simplificado.length < 3) {
    return cerrado
  }

  simplificado.push(simplificado[0].slice())
  return deduplicarAnillo(simplificado)
}

function simplificarCoordenadas(tipo, coordenadas, epsilon, decimales) {
  if (tipo === 'Polygon') {
    return coordenadas.map(anillo =>
      simplificarAnillo(anillo, epsilon, decimales),
    )
  }

  if (tipo === 'MultiPolygon') {
    return coordenadas.map(poligono =>
      poligono.map(anillo => simplificarAnillo(anillo, epsilon, decimales)),
    )
  }

  return coordenadas
}

export function simplificarGeometria(geometry, opciones = {}) {
  const decimales = opciones.decimales ?? DECIMALES_DEFAULT
  const epsilon = opciones.epsilon ?? 0

  if (!geometry?.type || !geometry.coordinates) {
    return geometry
  }

  return {
    type: geometry.type,
    coordinates: simplificarCoordenadas(
      geometry.type,
      geometry.coordinates,
      epsilon,
      decimales,
    ),
  }
}
