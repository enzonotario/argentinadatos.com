// Splits text on a separator that is outside templates, links and refs.
export function dividirNivelSuperior(texto, separador) {
  const partes = []
  let inicio = 0
  let plantillas = 0
  let enlaces = 0
  for (let i = 0; i < texto.length; i++) {
    const par = texto.slice(i, i + 2)
    if (par === '{{') {
      plantillas++
      i++
    } else if (par === '}}') {
      plantillas = Math.max(0, plantillas - 1)
      i++
    } else if (par === '[[') {
      enlaces++
      i++
    } else if (par === ']]') {
      enlaces = Math.max(0, enlaces - 1)
      i++
    } else if (texto.startsWith('<ref', i)) {
      const cierre = texto.indexOf('>', i)
      if (cierre < 0) continue
      if (texto[cierre - 1] === '/') {
        i = cierre
        continue
      }
      const fin = texto.indexOf('</ref>', cierre)
      if (fin < 0) continue
      i = fin + 5
    } else if (!plantillas && !enlaces && texto.startsWith(separador, i)) {
      partes.push(texto.slice(inicio, i))
      i += separador.length - 1
      inicio = i + 1
    }
  }
  partes.push(texto.slice(inicio))
  return partes
}

// Returns every template whose name matches, including nested ones.
export function buscarPlantillas(texto, nombre) {
  const encontradas = []
  const pila = []
  for (let i = 0; i < texto.length - 1; i++) {
    const par = texto.slice(i, i + 2)
    if (par === '{{') {
      pila.push(i)
      i++
    } else if (par === '}}' && pila.length) {
      const inicio = pila.pop()
      const cuerpo = texto.slice(inicio + 2, i)
      const [titulo, ...parametros] = dividirNivelSuperior(cuerpo, '|')
      if (titulo.trim().toLowerCase() === nombre) {
        encontradas.push({
          texto: texto.slice(inicio, i + 2),
          parametros,
          inicio,
        })
      }
      i++
    }
  }
  return encontradas.sort((a, b) => a.inicio - b.inicio)
}

export function parametrosPlantilla(parametros) {
  const nombrados = {}
  const posicionales = []
  for (const parametro of parametros) {
    const nombrado = parametro.match(/^\s*([\w-]+)\s*=([\s\S]*)$/)
    if (nombrado) nombrados[nombrado[1].toLowerCase()] = nombrado[2].trim()
    else posicionales.push(parametro.trim())
  }
  return { nombrados, posicionales }
}

export function enlacesWiki(texto) {
  return [...texto.matchAll(/\[\[([^[\]]+)\]\]/g)].map(([, cuerpo]) => {
    const [destino, ...resto] = cuerpo.split('|')
    const titulo = destino.replace(/_/g, ' ').trim()
    const archivo = /^(file|image):/i.test(titulo)
    const enlace = resto.find(item => /^link=/i.test(item.trim()))
    return {
      titulo,
      archivo,
      etiqueta: (resto.at(-1) ?? titulo).trim(),
      enlace: enlace ? enlace.trim().slice(5).replace(/_/g, ' ').trim() : null,
    }
  })
}

export function textoPlano(texto) {
  let plano = texto
    .replace(/<ref[^>]*\/>/gi, '')
    .replace(/<ref[\s\S]*?<\/ref>/gi, '')
  for (const nota of buscarPlantillas(plano, 'efn')) {
    plano = plano.replace(nota.texto, '')
  }
  plano = plano
    .replace(/\[\[(?:file|image):[^[\]]*\]\]/gi, '')
    .replace(/\[\[([^[\]]+)\]\]/g, (_, cuerpo) => cuerpo.split('|').at(-1))
    .replace(/\[(?:https?:)?\/\/\S+\s+([^\]]+)\]/g, '$1')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/'{2,}/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&ndash;|\{\{(?:snd|ndash|–)\}\}/gi, '–')
    .replace(/&amp;/g, '&')

  // Unwrap simple formatting templates such as {{small|...}}.
  const formato =
    /\{\{\s*(?:small|smaller|nowrap|center|nobold)\s*\|([^{}]*)\}\}/gi
  while (formato.test(plano)) {
    formato.lastIndex = 0
    plano = plano.replace(formato, '$1')
  }
  return plano.replace(/\s+/g, ' ').trim()
}

function extension(atributos, nombre) {
  const valor = atributos.match(
    new RegExp(`${nombre}\\s*=\\s*["']?(\\d+)`, 'i'),
  )
  return valor ? Math.max(1, Number(valor[1])) : 1
}

function crearCelda(crudo, encabezado) {
  const [primera, ...resto] = dividirNivelSuperior(crudo, '|')
  const conAtributos = resto.length > 0 && /^[\s\w-]+\s*=/.test(primera)
  const atributos = conAtributos ? primera : ''
  return {
    encabezado,
    atributos,
    contenido: (conAtributos ? resto.join('|') : crudo).trim(),
    filas: extension(atributos, 'rowspan'),
    columnas: extension(atributos, 'colspan'),
  }
}

// Parses a wikitable body into rows of cells.
export function parsearTablaWiki(tabla) {
  const filas = []
  let fila = []
  let ultima = null
  const cerrarFila = () => {
    if (fila.length) filas.push(fila)
    fila = []
    ultima = null
  }

  for (const linea of tabla.split('\n').slice(1)) {
    if (/^\s*\|\}/.test(linea)) break
    if (/^\s*\|-/.test(linea)) {
      cerrarFila()
      continue
    }
    if (/^\s*\|\+/.test(linea)) continue
    const inicio = linea.match(/^\s*([|!])(.*)$/)
    if (inicio) {
      const encabezado = inicio[1] === '!'
      const partes = encabezado
        ? dividirNivelSuperior(inicio[2], '!!').flatMap(parte =>
            dividirNivelSuperior(parte, '||'),
          )
        : dividirNivelSuperior(inicio[2], '||')
      for (const parte of partes) {
        ultima = { crudo: parte, encabezado }
        fila.push(ultima)
      }
    } else if (ultima && linea.trim()) {
      ultima.crudo += `\n${linea}`
    }
  }
  cerrarFila()
  return filas.map(celdas =>
    celdas.map(({ crudo, encabezado }) => crearCelda(crudo, encabezado)),
  )
}

// Expands rowspan and colspan. Each grid slot points to the source cell.
export function expandirTabla(filas) {
  const grilla = []
  filas.forEach((celdas, f) => {
    grilla[f] ??= []
    let c = 0
    for (const celda of celdas) {
      while (grilla[f][c]) c++
      const origen = { ...celda, fila: f, columna: c }
      for (let df = 0; df < celda.filas && f + df < filas.length; df++) {
        grilla[f + df] ??= []
        for (let dc = 0; dc < celda.columnas; dc++) {
          grilla[f + df][c + dc] = origen
        }
      }
      c += celda.columnas
    }
  })
  return grilla
}
