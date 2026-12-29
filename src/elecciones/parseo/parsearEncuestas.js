import { normalizarEtiqueta } from '@/elecciones/catalogo.js'
import { espacioDesde, slug } from '@/elecciones/encuestas.js'
import {
  buscarPlantillas,
  enlacesWiki,
  expandirTabla,
  parametrosPlantilla,
  parsearTablaWiki,
  textoPlano,
} from '@/elecciones/parseo/parsearTablaWiki.js'

const SUMA_MAXIMA = 101.5
const TOLERANCIA_VENTAJA = 0.15

const MESES = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
}

const MODALIDADES = {
  online: 'en línea',
  telephone: 'telefónica',
  phone: 'telefónica',
  'face-to-face': 'presencial',
  'in-person': 'presencial',
  mixed: 'mixta',
}

const COLUMNAS_FIJAS = [
  ['fecha', /^(fieldwork|date|polling date)/i],
  ['encuestadora', /^(polling firm|pollster|poll(ing)? (agency|company))/i],
  ['muestra', /^sample/i],
  ['otros', /^others?$/i],
  ['blanco', /^(blank|abst|undecided|don'?t know|none|dk)/i],
  ['ventaja', /^lead$/i],
  ['enlace', /^(link|source|ref)/i],
]

const PREGUNTAS = [
  ['candidato', /^by candidates?$/i],
  ['espacio', /^by (political )?(coalitions?|part(y|ies)|alliances?)$/i],
]

function redondear(valor) {
  return Math.round(valor * 1000) / 1000
}

function fechaIso(anio, mes, dia) {
  const fecha = new Date(Date.UTC(anio, mes - 1, dia))
  if (
    fecha.getUTCFullYear() !== anio ||
    fecha.getUTCMonth() !== mes - 1 ||
    fecha.getUTCDate() !== dia
  ) {
    throw new Error(`invalid date ${anio}-${mes}-${dia}`)
  }
  return fecha.toISOString().slice(0, 10)
}

function ultimoDia(anio, mes) {
  return new Date(Date.UTC(anio, mes, 0)).getUTCDate()
}

function parteFecha(texto) {
  const coincidencia = texto
    .trim()
    .match(/^(?:(\d{1,2})\s*)?(?:([a-z]+)\.?\s*)?(\d{4})?$/i)
  if (!coincidencia || !texto.trim()) {
    throw new Error(`unrecognized date "${texto}"`)
  }
  const [, dia, nombreMes, anio] = coincidencia
  let mes = null
  if (nombreMes) {
    mes = MESES[nombreMes.slice(0, 3).toLowerCase()]
    if (!mes) throw new Error(`unrecognized month "${nombreMes}"`)
  }
  return {
    dia: dia ? Number(dia) : null,
    mes,
    anio: anio ? Number(anio) : null,
  }
}

// Month-only fieldwork spans the whole month.
export function parsearFechasCampo(texto, anioPorDefecto = null) {
  const partes = texto.split(/\s*[-–—]\s*/)
  if (partes.length > 2) throw new Error(`unrecognized date "${texto}"`)
  const fin = parteFecha(partes.at(-1))
  const anioFin = fin.anio ?? anioPorDefecto
  if (!fin.mes || !anioFin) throw new Error(`incomplete date "${texto}"`)
  const hasta = fechaIso(
    anioFin,
    fin.mes,
    fin.dia ?? ultimoDia(anioFin, fin.mes),
  )

  const inicio = partes.length === 2 ? parteFecha(partes[0]) : fin
  const mesInicio = inicio.mes ?? fin.mes
  let anioInicio = inicio.anio ?? anioFin
  if (!inicio.anio && mesInicio > fin.mes) anioInicio -= 1
  const desde = fechaIso(anioInicio, mesInicio, inicio.dia ?? 1)
  if (desde > hasta) throw new Error(`start ${desde} after end ${hasta}`)
  return { desde, hasta }
}

export function parsearMuestra(contenido) {
  const texto = textoPlano(contenido)
  if (!texto || /^[-–—?]$/.test(texto))
    return { muestra: null, modalidad: null }
  const coincidencia = texto.match(/^(\d{1,3}(?:[,.]\d{3})+|\d+)\s*(.*)$/)
  if (!coincidencia) throw new Error(`unrecognized sample "${texto}"`)
  const muestra = Number(coincidencia[1].replace(/[,.]/g, ''))
  const resto = coincidencia[2].replace(/^\((.*)\)$/, '$1').trim()
  const modalidad = resto ? (MODALIDADES[resto.toLowerCase()] ?? resto) : null
  return { muestra, modalidad }
}

function parsearPorcentaje(contenido) {
  const texto = textoPlano(contenido)
  if (/^[-–—]$/.test(texto)) return null
  const coincidencia = texto.match(/^(\d+(?:\.\d+)?)\s*%?$/)
  if (!coincidencia) throw new Error(`unrecognized percentage "${texto}"`)
  const valor = Number(coincidencia[1])
  if (valor < 0 || valor > 100)
    throw new Error(`percentage out of range ${valor}`)
  return valor
}

function validarUrl(url) {
  if (!url) throw new Error('missing poll url')
  let analizada
  try {
    analizada = new URL(url)
  } catch {
    throw new Error(`invalid url "${url}"`)
  }
  if (!['http:', 'https:'].includes(analizada.protocol)) {
    throw new Error(`unsupported url "${url}"`)
  }
  return url
}

function nombreEnlace(titulo) {
  return titulo.replace(/\s*\([^)]*\)$/, '').trim()
}

function espacioDeEnlace(enlace) {
  return espacioDesde(enlace.titulo) ?? espacioDesde(enlace.etiqueta)
}

function exigirEspacio(valor, contexto) {
  if (!valor) throw new Error(`Unknown political space in "${contexto}"`)
  return valor
}

function notasDe(contenido, notasNombradas) {
  return buscarPlantillas(contenido, 'efn').map(({ parametros }) => {
    const { nombrados, posicionales } = parametrosPlantilla(parametros)
    const texto = posicionales[0] || nombrados['1'] || ''
    return texto || notasNombradas.get(nombrados.name) || ''
  })
}

function indexarNotas(wikitexto) {
  const notas = new Map()
  for (const { parametros } of buscarPlantillas(wikitexto, 'efn')) {
    const { nombrados, posicionales } = parametrosPlantilla(parametros)
    const texto = posicionales[0] || nombrados['1']
    if (nombrados.name && texto) notas.set(nombrados.name, texto)
  }
  return notas
}

function indexarReferencias(wikitexto) {
  const referencias = new Map()
  for (const [, nombre, cuerpo] of wikitexto.matchAll(
    /<ref\s+name\s*=\s*["']?([^"'>/]+?)["']?\s*>([\s\S]*?)<\/ref>/gi,
  )) {
    if (!referencias.has(nombre.trim())) referencias.set(nombre.trim(), cuerpo)
  }
  return referencias
}

function urlDeReferencias(contenido, referencias) {
  for (const [etiqueta, atributos] of contenido.matchAll(/<ref([^>]*)>/gi)) {
    const nombre = atributos.match(/name\s*=\s*["']?([^"'>/]+?)["']?\s*\/?$/i)
    const cuerpo = etiqueta.endsWith('/>')
      ? (referencias.get(nombre?.[1]?.trim()) ?? '')
      : contenido.slice(contenido.indexOf(etiqueta)).split('</ref>')[0]
    const url = cuerpo.match(/\|\s*url\s*=\s*([^|}\s]+)/i)
    if (url) return url[1]
    const externa = cuerpo.match(/\[(\w+:\/\/[^\s\]]+)/)
    if (externa) return externa[1]
  }
  return null
}

function opcionCandidato(celdas, notas) {
  for (const celda of celdas) {
    let contenido = celda.contenido
    for (const nota of buscarPlantillas(contenido, 'efn')) {
      contenido = contenido.replace(nota.texto, '')
    }
    const enlaces = enlacesWiki(contenido).filter(item => !item.archivo)
    if (!enlaces.length) continue
    const [persona, resto = ''] = contenido.split(/<br\s*\/?>/i)
    const candidato =
      enlacesWiki(persona).find(item => !item.archivo) ?? enlaces[0]
    const partidos = enlacesWiki(resto).filter(item => !item.archivo)
    let espacio = null
    if (partidos.length) {
      // "PJ–FP" names the party first and the coalition last.
      espacio = exigirEspacio(espacioDeEnlace(partidos.at(-1)), resto)
    } else if (textoPlano(resto)) {
      espacio = exigirEspacio(espacioDesde(textoPlano(resto)), resto)
    }
    const nombre = nombreEnlace(candidato.titulo)
    const inhabilitado = celdas.some(item =>
      [item.contenido, ...notasDe(item.contenido, notas)].some(texto =>
        /\bineligible\b/i.test(texto),
      ),
    )
    return {
      id: slug(nombre),
      nombre,
      espacio,
      ...(inhabilitado ? { inhabilitado: true } : {}),
    }
  }
  return null
}

function opcionEspacio(celdas) {
  for (const celda of celdas) {
    for (const enlace of enlacesWiki(celda.contenido)) {
      const espacio = enlace.archivo
        ? enlace.enlace && espacioDesde(enlace.enlace)
        : espacioDeEnlace(enlace)
      if (espacio) return { id: slug(espacio), nombre: espacio, espacio }
    }
    const texto = textoPlano(celda.contenido)
    const espacio = texto && espacioDesde(texto)
    if (espacio) return { id: slug(espacio), nombre: espacio, espacio }
  }
  return null
}

function columnasDe(encabezados, pregunta, notas) {
  const ancho = encabezados[0].length
  const columnas = []
  for (let c = 0; c < ancho; c++) {
    const celdas = [
      ...new Set(encabezados.map(fila => fila[c]).filter(Boolean)),
    ]
    const textos = celdas
      .map(celda => textoPlano(celda.contenido))
      .filter(Boolean)
    const fija = COLUMNAS_FIJAS.find(([, patron]) =>
      textos.some(texto => patron.test(texto)),
    )
    if (fija) {
      columnas.push({ tipo: fija[0] })
      continue
    }
    const opcion =
      pregunta === 'candidato'
        ? opcionCandidato(celdas, notas)
        : opcionEspacio(celdas)
    if (!opcion) {
      throw new Error(
        `Unknown poll column "${celdas.map(celda => celda.contenido).join(' / ')}"`,
      )
    }
    columnas.push({ tipo: 'opcion', opcion })
  }
  for (const requerida of ['fecha', 'encuestadora']) {
    if (!columnas.some(columna => columna.tipo === requerida)) {
      throw new Error(`Poll table without ${requerida} column`)
    }
  }
  const ids = columnas.filter(c => c.opcion).map(c => c.opcion.id)
  if (new Set(ids).size !== ids.length || ids.length < 2) {
    throw new Error('Poll table has invalid option columns')
  }
  return columnas
}

function detalleOtros(contenido, notas) {
  const detalle = []
  for (const nota of notasDe(contenido, notas)) {
    for (const linea of nota.split(/<br\s*\/?>|;|\n/i)) {
      if (!linea.trim()) continue
      const enlace = enlacesWiki(linea).find(item => !item.archivo)
      const texto = textoPlano(linea)
      const coincidencia = texto.match(
        /^(.+?)\s*(?:\(([^)]+)\))?\s*:\s*(\d+(?:\.\d+)?)\s*%?$/,
      )
      if (!coincidencia)
        throw new Error(`unrecognized others detail "${texto}"`)
      const [, nombre, sigla, valor] = coincidencia
      const porcentaje = Number(valor)
      if (porcentaje > 100)
        throw new Error(`percentage out of range ${porcentaje}`)
      const espacio = sigla ? espacioDesde(sigla) : null
      if (sigla && !espacio)
        throw new Error(`unknown political space "${sigla}"`)
      detalle.push({
        nombre: enlace ? nombreEnlace(enlace.titulo) : nombre.trim(),
        espacio,
        porcentaje,
      })
    }
  }
  return detalle
}

function parsearFila(fila, columnas, contexto) {
  if (fila.length !== columnas.length) {
    throw new Error(`expected ${columnas.length} cells, got ${fila.length}`)
  }
  for (let c = 0; c < columnas.length; c++) {
    if (!fila[c]) throw new Error(`missing cell ${c + 1}`)
  }
  const celdaDe = tipo => fila[columnas.findIndex(c => c.tipo === tipo)]

  const { desde, hasta } = parsearFechasCampo(
    textoPlano(celdaDe('fecha').contenido),
    contexto.anio,
  )
  if (hasta > contexto.hoy) throw new Error(`date in the future ${hasta}`)

  const firma = celdaDe('encuestadora').contenido
  const externo = firma.match(/\[([a-z][\w+.-]*:\/\/[^\s\]]+)\s+([^\]]+)\]/i)
  const encuestadora = textoPlano(externo ? externo[2] : firma)
  if (!encuestadora) throw new Error('missing polling firm')

  const enlace = celdaDe('enlace')?.contenido ?? ''
  const url = validarUrl(
    externo?.[1] ??
      urlDeReferencias(enlace, contexto.referencias) ??
      enlace.match(/\[([a-z][\w+.-]*:\/\/[^\s\]]+)/i)?.[1] ??
      urlDeReferencias(firma, contexto.referencias),
  )

  const muestraCelda = celdaDe('muestra')
  const { muestra, modalidad } = muestraCelda
    ? parsearMuestra(muestraCelda.contenido)
    : { muestra: null, modalidad: null }

  const resultados = []
  let otros = null
  let otrosDetalle = []
  const blancos = []
  columnas.forEach((columna, c) => {
    const { contenido } = fila[c]
    if (columna.tipo === 'opcion') {
      const porcentaje = parsearPorcentaje(contenido)
      if (porcentaje === null) return
      const { inhabilitado, ...opcion } = columna.opcion
      resultados.push({
        ...opcion,
        porcentaje,
        ...(inhabilitado ? { inhabilitado: true } : {}),
      })
    } else if (columna.tipo === 'otros') {
      otros = parsearPorcentaje(contenido)
      otrosDetalle = detalleOtros(contenido, contexto.notas)
    } else if (columna.tipo === 'blanco') {
      const valor = parsearPorcentaje(contenido)
      if (valor !== null) blancos.push(valor)
    }
  })
  if (resultados.length < 2) throw new Error('fewer than two results')

  // Separate blank and undecided columns are combined into one figure.
  const blancoOIndeciso = blancos.length
    ? redondear(blancos.reduce((a, b) => a + b, 0))
    : null
  const suma = redondear(
    resultados.reduce((total, item) => total + item.porcentaje, 0) +
      (otros ?? 0) +
      (blancoOIndeciso ?? 0),
  )
  if (suma > SUMA_MAXIMA) throw new Error(`percentages add up to ${suma}`)

  const sumaDetalle = otrosDetalle.reduce((t, item) => t + item.porcentaje, 0)
  if (
    otrosDetalle.length &&
    (otros === null || sumaDetalle > otros + TOLERANCIA_VENTAJA)
  ) {
    throw new Error('others detail exceeds the others figure')
  }

  const ventajaCelda = celdaDe('ventaja')
  const ventaja = ventajaCelda ? textoPlano(ventajaCelda.contenido) : null

  return {
    encuesta: {
      pregunta: contexto.pregunta,
      desde,
      hasta,
      encuestadora,
      muestra,
      modalidad,
      url,
      resultados,
      otros,
      otrosDetalle,
      blancoOIndeciso,
    },
    ventaja,
  }
}

function diferencia(valores) {
  const [primero, segundo] = [...valores].sort((a, b) => b - a)
  return redondear(primero - segundo)
}

function revisarVentaja(encuesta, ventaja) {
  if (ventaja === null || /^[-–—]$/.test(ventaja)) return null
  const publicada = /^tie$/i.test(ventaja)
    ? 0
    : /^\d+(?:\.\d+)?%?$/.test(ventaja)
      ? Number.parseFloat(ventaja)
      : null
  const valores = encuesta.resultados.map(item => item.porcentaje)
  const calculada = diferencia(valores)
  const conOtros = diferencia([
    ...valores,
    ...encuesta.otrosDetalle.map(item => item.porcentaje),
  ])
  const coincide = valor =>
    publicada !== null &&
    Math.abs(valor - publicada) <= TOLERANCIA_VENTAJA + 1e-9
  if (coincide(calculada) || coincide(conOtros)) return null
  return { id: encuesta.id, publicada: ventaja, calculada }
}

// Finds the poll tables inside the "Opinion polls" section.
function tablasDeEncuestas(wikitexto, informe) {
  const lineas = wikitexto.split('\n')
  const tablas = []
  let pila = []
  let dentro = false
  let encontrada = false
  for (let i = 0; i < lineas.length; i++) {
    const titulo = lineas[i].match(/^(={2,6})\s*(.+?)\s*\1\s*$/)
    if (titulo) {
      const nivel = titulo[1].length
      const nombre = textoPlano(titulo[2])
      if (nivel === 2) {
        dentro = /^opinion poll(s|ing)?$/i.test(nombre)
        encontrada ||= dentro
      }
      pila = pila.filter(item => item.nivel < nivel)
      pila.push({ nivel, nombre })
      continue
    }
    if (!dentro || !lineas[i].startsWith('{|')) continue
    const fin = lineas.findIndex((linea, j) => j > i && linea.startsWith('|}'))
    if (fin < 0) throw new Error('Unterminated poll table')
    const ruta = pila.map(item => item.nombre)
    const pregunta = PREGUNTAS.find(([, patron]) =>
      ruta.some(nombre => patron.test(nombre)),
    )?.[0]
    const seccion = ruta.slice(1).join(' / ')
    if (pregunta) {
      const anio = ruta.map(Number).find(n => n > 1900 && n < 3000) ?? null
      tablas.push({
        pregunta,
        anio,
        seccion,
        contenido: lineas.slice(i, fin + 1).join('\n'),
      })
    } else {
      informe.tablasIgnoradas.push(seccion)
    }
    i = fin
  }
  if (!encontrada) throw new Error('Opinion polls section not found')
  return tablas
}

export function parsearEncuestas(wikitexto, { hoy }) {
  const texto = wikitexto.replace(/<!--[\s\S]*?-->/g, '')
  const notas = indexarNotas(texto)
  const referencias = indexarReferencias(texto)
  const informe = {
    omitidas: [],
    eventos: [],
    ventajas: [],
    tablasIgnoradas: [],
  }
  const encuestas = []
  const escenarios = new Map()

  for (const tabla of tablasDeEncuestas(texto, informe)) {
    const filas = parsearTablaWiki(tabla.contenido)
    const grilla = expandirTabla(filas)
    let corte = 0
    while (corte < filas.length && filas[corte].every(c => c.encabezado))
      corte++
    if (!corte) throw new Error(`Poll table without header in ${tabla.seccion}`)
    const columnas = columnasDe(grilla.slice(0, corte), tabla.pregunta, notas)
    const contexto = { ...tabla, hoy, notas, referencias }

    for (let f = corte; f < filas.length; f++) {
      const propias = filas[f]
      const fila = grilla[f]
      if (propias.some(celda => celda.columnas > 1)) {
        informe.eventos.push({
          seccion: tabla.seccion,
          texto: propias.map(celda => textoPlano(celda.contenido)).join(' '),
        })
        continue
      }
      try {
        const { encuesta, ventaja } = parsearFila(fila, columnas, contexto)
        const clave = `${slug(encuesta.encuestadora)}-${encuesta.hasta}-${encuesta.pregunta}`
        const escenario = (escenarios.get(clave) ?? 0) + 1
        escenarios.set(clave, escenario)
        const { pregunta, ...resto } = encuesta
        const completa = {
          id: `${clave}-${escenario}`,
          pregunta,
          escenario,
          ...resto,
        }
        encuestas.push(completa)
        const desvio = revisarVentaja(completa, ventaja)
        if (desvio) informe.ventajas.push(desvio)
      } catch (error) {
        informe.omitidas.push({
          seccion: tabla.seccion,
          fila: fila
            .slice(0, 2)
            .map(celda => textoPlano(celda?.contenido ?? ''))
            .join(' | '),
          motivo: error.message,
        })
      }
    }
  }

  encuestas.sort(
    (a, b) =>
      b.hasta.localeCompare(a.hasta) ||
      b.desde.localeCompare(a.desde) ||
      normalizarEtiqueta(a.encuestadora).localeCompare(
        normalizarEtiqueta(b.encuestadora),
      ) ||
      a.pregunta.localeCompare(b.pregunta) ||
      a.escenario - b.escenario,
  )
  return { encuestas, informe }
}
