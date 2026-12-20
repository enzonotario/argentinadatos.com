import {
  CANALES,
  JURISDICCIONES_SUPERMERCADOS,
  MEDIOS_DE_PAGO,
  RUBROS_AUTOSERVICIOS,
  RUBROS_SUPERMERCADOS,
  TOTAL_PAIS,
} from '@/consumo/catalogo.js'
import {
  encontrarFila,
  filaTiene,
  hojaCuadro,
  leerLibroConsumo,
} from '@/consumo/parseo/hojas.js'
import {
  claveCelda,
  coincideEncabezado,
  enteroCuadro,
  fechaDesdeCelda,
  milesDesdeMillones,
} from '@/consumo/parseo/valores.js'

function parsearCuadroTotales(filas) {
  const filaEncabezado = encontrarFila(
    filas,
    fila =>
      (filaTiene(fila, 'Período') || filaTiene(fila, 'Periodo')) &&
      filaTiene(fila, 'Ventas totales'),
    'period header in Cuadro 3',
  )
  const filaUnidad =
    filas[filaEncabezado + 2] || filas[filaEncabezado + 1] || []
  const unidad = claveCelda(filaUnidad[1] || filaUnidad[2] || '')
  if (unidad && !unidad.includes('millon')) {
    throw new Error('Cuadro 3 is not expressed in millones de pesos')
  }

  const porFecha = new Map()
  for (const fila of filas.slice(filaEncabezado + 1)) {
    const fecha = fechaDesdeCelda(fila?.[0])
    if (!fecha) continue
    porFecha.set(fecha, {
      fecha,
      ventasCorrientes: milesDesdeMillones(fila[1]),
      ventasConstantes: milesDesdeMillones(fila[2]),
    })
  }
  if (!porFecha.size) {
    throw new Error('Cuadro 3 has no monthly totals')
  }
  return porFecha
}

function columnasPorEncabezado(fila, catalogo, etiqueta) {
  const columnas = {}
  for (const item of catalogo) {
    const indice = (fila || []).findIndex(celda =>
      coincideEncabezado(celda, item.encabezados),
    )
    if (indice < 0) {
      throw new Error(`Missing ${etiqueta} column ${item.id}`)
    }
    columnas[item.id] = indice
  }
  return columnas
}

function parsearCuadroCanalMedios(filas) {
  const filaGrupo = encontrarFila(
    filas,
    fila =>
      (filaTiene(fila, 'Período') || filaTiene(fila, 'Periodo')) &&
      (filaTiene(fila, 'Canal de venta') || filaTiene(fila, 'Medio de pago')),
    'channel header in Cuadro 4',
  )
  const filaNombres = filas[filaGrupo + 1] || []
  const canales = columnasPorEncabezado(filaNombres, CANALES, 'channel')
  const medios = columnasPorEncabezado(filaNombres, MEDIOS_DE_PAGO, 'payment')
  const porFecha = new Map()

  for (const fila of filas.slice(filaGrupo + 1)) {
    const fecha = fechaDesdeCelda(fila?.[0])
    if (!fecha) continue
    porFecha.set(fecha, {
      fecha,
      ventasCorrientes: enteroCuadro(fila[1]),
      canal: Object.fromEntries(
        CANALES.map(item => [item.id, enteroCuadro(fila[canales[item.id]])]),
      ),
      mediosDePago: Object.fromEntries(
        MEDIOS_DE_PAGO.map(item => [
          item.id,
          enteroCuadro(fila[medios[item.id]]),
        ]),
      ),
    })
  }
  if (!porFecha.size) {
    throw new Error('Cuadro 4 has no monthly rows')
  }
  return porFecha
}

function bloquesJurisdiccion(filaJurisdiccion, jurisdicciones) {
  const inicios = []
  for (let i = 0; i < (filaJurisdiccion || []).length; i++) {
    const texto = filaJurisdiccion[i]
    if (!texto) continue
    if (coincideEncabezado(texto, TOTAL_PAIS.encabezados)) {
      inicios.push({ id: TOTAL_PAIS.id, indice: i, total: true })
      continue
    }
    const hallada = jurisdicciones.find(item =>
      coincideEncabezado(texto, item.encabezados),
    )
    if (hallada) {
      inicios.push({ id: hallada.id, indice: i, total: false })
    }
  }

  const faltantes = jurisdicciones
    .filter(item => !inicios.some(bloque => bloque.id === item.id))
    .map(item => item.id)
  if (faltantes.length) {
    throw new Error(`Missing jurisdictions: ${faltantes.join(', ')}`)
  }
  if (!inicios.some(bloque => bloque.total)) {
    throw new Error('Missing Total del país block')
  }

  return inicios
    .sort((a, b) => a.indice - b.indice)
    .map((bloque, indice, lista) => ({
      ...bloque,
      hasta: lista[indice + 1]?.indice ?? Number.POSITIVE_INFINITY,
    }))
}

function columnasRubro(filaRubros, bloque, rubros) {
  const columnas = {}
  const totalIndice = bloque.indice
  if (
    !coincideEncabezado(filaRubros[totalIndice], ['Total', 'Ventas totales'])
  ) {
    throw new Error(`Missing total column for ${bloque.id}`)
  }
  columnas.total = totalIndice
  for (const rubro of rubros) {
    let hallado = -1
    for (
      let i = bloque.indice;
      i < bloque.hasta && i < filaRubros.length;
      i++
    ) {
      if (coincideEncabezado(filaRubros[i], rubro.encabezados)) {
        hallado = i
        break
      }
    }
    if (hallado < 0) {
      throw new Error(`Missing rubro ${rubro.id} for ${bloque.id}`)
    }
    columnas[rubro.id] = hallado
  }
  return columnas
}

function parsearCuadroRubros(filas, { rubros, jurisdicciones }) {
  const indiceJurisdiccion = encontrarFila(
    filas,
    fila =>
      (filaTiene(fila, 'Período') || filaTiene(fila, 'Periodo')) &&
      (filaTiene(fila, 'Total del país') || filaTiene(fila, 'Total del pais')),
    'jurisdiction header in Cuadro 5',
  )
  const filaJurisdiccion = filas[indiceJurisdiccion] || []
  const filaRubros = filas[indiceJurisdiccion + 1] || []
  const bloques = bloquesJurisdiccion(filaJurisdiccion, jurisdicciones)
  const columnas = Object.fromEntries(
    bloques.map(bloque => [
      bloque.id,
      columnasRubro(filaRubros, bloque, rubros),
    ]),
  )
  const nacional = new Map()
  const porJurisdiccion = []

  for (const fila of filas.slice(indiceJurisdiccion + 1)) {
    const fecha = fechaDesdeCelda(fila?.[0])
    if (!fecha) continue
    const colsNac = columnas[TOTAL_PAIS.id]
    nacional.set(fecha, {
      fecha,
      ventasCorrientes: enteroCuadro(fila[colsNac.total]),
      rubros: Object.fromEntries(
        rubros.map(rubro => [rubro.id, enteroCuadro(fila[colsNac[rubro.id]])]),
      ),
    })
    for (const jurisdiccion of jurisdicciones) {
      const cols = columnas[jurisdiccion.id]
      porJurisdiccion.push({
        fecha,
        jurisdiccionId: jurisdiccion.id,
        ventasCorrientes: enteroCuadro(fila[cols.total]),
        rubros: Object.fromEntries(
          rubros.map(rubro => [rubro.id, enteroCuadro(fila[cols[rubro.id]])]),
        ),
      })
    }
  }

  if (!nacional.size) {
    throw new Error('Cuadro 5 has no monthly rows')
  }
  return { nacional, porJurisdiccion }
}

function columnasBocas(filaNombres, bloque) {
  const nombres = {
    ventasCorrientes: ['Ventas totales', 'Total'],
    bocas: ['Cantidad de bocas'],
    superficie: [
      'Superficie del área de ventas',
      'Superficie del area de ventas',
    ],
  }
  const columnas = {}
  for (const [campo, encabezados] of Object.entries(nombres)) {
    let hallado = -1
    for (
      let i = bloque.indice;
      i < bloque.hasta && i < (filaNombres || []).length;
      i++
    ) {
      if (coincideEncabezado(filaNombres[i], encabezados)) {
        hallado = i
        break
      }
    }
    if (hallado < 0) {
      throw new Error(`Missing ${campo} for ${bloque.id}`)
    }
    columnas[campo] = hallado
  }
  return columnas
}

function parsearCuadroBocas(filas, jurisdicciones) {
  const indiceJurisdiccion = encontrarFila(
    filas,
    fila =>
      (filaTiene(fila, 'Período') || filaTiene(fila, 'Periodo')) &&
      (filaTiene(fila, 'Total del país') || filaTiene(fila, 'Total del pais')),
    'jurisdiction header in Cuadro 6',
  )
  const filaJurisdiccion = filas[indiceJurisdiccion] || []
  const filaNombres = filas[indiceJurisdiccion + 1] || []
  const bloques = bloquesJurisdiccion(filaJurisdiccion, jurisdicciones)
  const columnas = Object.fromEntries(
    bloques.map(bloque => [bloque.id, columnasBocas(filaNombres, bloque)]),
  )
  const filasSalida = []

  for (const fila of filas.slice(indiceJurisdiccion + 1)) {
    const fecha = fechaDesdeCelda(fila?.[0])
    if (!fecha) continue
    for (const jurisdiccion of jurisdicciones) {
      const cols = columnas[jurisdiccion.id]
      filasSalida.push({
        fecha,
        jurisdiccionId: jurisdiccion.id,
        ventasCorrientes: enteroCuadro(fila[cols.ventasCorrientes]),
        bocas: enteroCuadro(fila[cols.bocas]),
        superficie: enteroCuadro(fila[cols.superficie]),
      })
    }
  }
  if (!filasSalida.length) {
    throw new Error('Cuadro 6 has no monthly rows')
  }
  return filasSalida
}

function parsearLibroEncuesta(buffer, opciones) {
  const libro = leerLibroConsumo(buffer)
  const cuadro3 = parsearCuadroTotales(hojaCuadro(libro, 3).filas)
  const cuadro4 = parsearCuadroCanalMedios(hojaCuadro(libro, 4).filas)
  const cuadro5 = parsearCuadroRubros(hojaCuadro(libro, 5).filas, opciones)
  const cuadro6 = opciones.jurisdicciones.length
    ? parsearCuadroBocas(hojaCuadro(libro, 6).filas, opciones.jurisdicciones)
    : []

  return { cuadro3, cuadro4, cuadro5, cuadro6 }
}

export function parsearLibroSupermercados(buffer) {
  return parsearLibroEncuesta(buffer, {
    rubros: RUBROS_SUPERMERCADOS,
    jurisdicciones: JURISDICCIONES_SUPERMERCADOS,
  })
}

export function parsearLibroAutoservicios(buffer) {
  return parsearLibroEncuesta(buffer, {
    rubros: RUBROS_AUTOSERVICIOS,
    jurisdicciones: [],
  })
}
