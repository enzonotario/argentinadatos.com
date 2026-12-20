import * as XLSX from 'xlsx'
import {
  clasificarFilaOpex,
  esFilaPie,
  slugOpex,
} from '@/comercio-exterior/provincias/provinciasOpex.js'
import {
  anioDesdeEncabezado,
  claveCelda,
  esHojaBloqueAnual,
  millonesOpex,
  textoCelda,
} from '@/comercio-exterior/provincias/parseo/valores.js'

export function leerLibroOpex(buffer) {
  return XLSX.read(buffer, { type: 'buffer', cellDates: false })
}

function filasDeHoja(libro, nombre) {
  return XLSX.utils.sheet_to_json(libro.Sheets[nombre], {
    header: 1,
    raw: true,
    defval: null,
  })
}

function hojasBloqueAnual(libro) {
  const hojas = libro.SheetNames.filter(esHojaBloqueAnual)
  if (!hojas.length) {
    throw new Error('OPEX workbook has no year-block sheets')
  }
  return hojas
}

function primeraEtiqueta(fila) {
  for (const celda of fila || []) {
    const texto = textoCelda(celda)
    if (texto) return texto
  }
  return ''
}

function indiceFila(filas, predicado) {
  return filas.findIndex(fila => predicado(fila || []))
}

function columnasAnio(fila) {
  const columnas = []
  for (let columna = 0; columna < (fila || []).length; columna++) {
    const anio = anioDesdeEncabezado(fila[columna])
    if (anio) columnas.push({ columna, ...anio })
  }
  return columnas
}

function bloqueAniosValores(fila) {
  const columnas = []
  let empezado = false
  for (let columna = 0; columna < (fila || []).length; columna++) {
    const anio = anioDesdeEncabezado(fila[columna])
    if (anio) {
      empezado = true
      columnas.push({ columna, ...anio })
      continue
    }
    if (empezado) break
  }
  return columnas
}

function esEncabezadoRegionProvincia(fila) {
  const claves = (fila || []).map(celda => claveCelda(celda))
  return (
    claves.includes('provincias') &&
    claves.some(clave => clave.startsWith('regiones economicas'))
  )
}

function etiquetaFilaRegionProvincia(fila, columnaRegion, columnaProvincia) {
  return {
    region: textoCelda(fila?.[columnaRegion]),
    provincia: textoCelda(fila?.[columnaProvincia]),
  }
}

function parsearHojaTotales(filas, hoja) {
  const filaEncabezado = indiceFila(filas, esEncabezadoRegionProvincia)
  if (filaEncabezado < 0) {
    throw new Error(`Missing region header in sheet ${hoja}`)
  }

  const encabezado = filas[filaEncabezado] || []
  let columnaRegion = encabezado.findIndex(celda =>
    claveCelda(celda).startsWith('regiones economicas'),
  )
  let columnaProvincia = encabezado.findIndex(
    celda => claveCelda(celda) === 'provincias',
  )
  if (columnaRegion < 0) columnaRegion = 0
  if (columnaProvincia < 0) columnaProvincia = columnaRegion + 1

  let columnas = []
  for (
    let i = filaEncabezado;
    i < Math.min(filas.length, filaEncabezado + 4);
    i++
  ) {
    const candidatas = bloqueAniosValores(filas[i] || [])
    if (candidatas.length >= 2) {
      columnas = candidatas
      break
    }
  }
  if (!columnas.length) {
    throw new Error(`Missing year headers in sheet ${hoja}`)
  }

  const filasDatos = []
  for (let i = filaEncabezado + 1; i < filas.length; i++) {
    const fila = filas[i] || []
    const etiqueta = primeraEtiqueta(fila)
    if (esFilaPie(etiqueta) || esFilaPie(fila[0]) || esFilaPie(fila[1])) break
    const { region, provincia } = etiquetaFilaRegionProvincia(
      fila,
      columnaRegion,
      columnaProvincia,
    )
    const clasificada = clasificarFilaOpex(region, provincia)
    if (!clasificada) continue
    const valores = {}
    for (const item of columnas) {
      valores[item.anio] = millonesOpex(fila[item.columna])
    }
    filasDatos.push({ ...clasificada, valores })
  }

  if (!filasDatos.some(fila => fila.tipo === 'total')) {
    throw new Error(`Missing national total in sheet ${hoja}`)
  }

  return {
    hoja,
    anios: columnas.map(item => ({
      anio: item.anio,
      provisorio: item.provisorio,
    })),
    filas: filasDatos,
  }
}

function grupoRubro(texto) {
  const clave = claveCelda(texto)
  if (!clave) return null
  if (clave === 'total') return 'total'
  if (clave.startsWith('productos primarios')) return 'primarios'
  if (clave.includes('origen agropecuario')) return 'moa'
  if (clave.includes('origen industrial')) return 'moi'
  if (clave.startsWith('combustibles')) return 'combustibles'
  return null
}

function parsearHojaRubros(filas, hoja) {
  const filaGrupos = indiceFila(filas, fila =>
    fila.some(celda => grupoRubro(celda) === 'primarios'),
  )
  if (filaGrupos < 0) {
    throw new Error(`Missing rubro headers in sheet ${hoja}`)
  }

  const gruposFila = filas[filaGrupos] || []
  const inicios = []
  for (let columna = 0; columna < gruposFila.length; columna++) {
    const grupo = grupoRubro(gruposFila[columna])
    if (grupo) inicios.push({ grupo, columna })
  }

  let filaAnios = -1
  for (let i = filaGrupos; i < Math.min(filas.length, filaGrupos + 4); i++) {
    if (columnasAnio(filas[i] || []).length >= 2) {
      filaAnios = i
      break
    }
  }
  if (filaAnios < 0) {
    throw new Error(`Missing year headers in rubros sheet ${hoja}`)
  }

  const grupos = {}
  for (let i = 0; i < inicios.length; i++) {
    const inicio = inicios[i].columna
    const fin =
      i + 1 < inicios.length
        ? inicios[i + 1].columna
        : (filas[filaAnios] || []).length
    const columnas = []
    for (let columna = inicio; columna < fin; columna++) {
      const anio = anioDesdeEncabezado(filas[filaAnios][columna])
      if (anio) columnas.push({ columna, ...anio })
    }
    grupos[inicios[i].grupo] = columnas
  }

  if (!grupos.total?.length || !grupos.primarios?.length) {
    throw new Error(`Incomplete rubro year groups in sheet ${hoja}`)
  }

  const filaEncabezado = indiceFila(filas, esEncabezadoRegionProvincia)
  const encabezado = filas[Math.max(filaEncabezado, 0)] || []
  let columnaRegion = encabezado.findIndex(celda =>
    claveCelda(celda).startsWith('regiones economicas'),
  )
  let columnaProvincia = encabezado.findIndex(
    celda => claveCelda(celda) === 'provincias',
  )
  if (columnaRegion < 0) columnaRegion = 0
  if (columnaProvincia < 0) {
    columnaProvincia = grupos.total[0].columna - 1
  }

  const filasDatos = []
  for (let i = filaAnios + 1; i < filas.length; i++) {
    const fila = filas[i] || []
    const etiqueta = primeraEtiqueta(fila)
    if (esFilaPie(etiqueta) || esFilaPie(fila[0]) || esFilaPie(fila[1])) break
    const { region, provincia } = etiquetaFilaRegionProvincia(
      fila,
      columnaRegion,
      columnaProvincia,
    )
    const clasificada = clasificarFilaOpex(region, provincia)
    if (!clasificada) continue
    const valores = {}
    for (const item of grupos.total) {
      valores[item.anio] = {
        total: millonesOpex(fila[item.columna]),
        primarios: millonesOpex(
          fila[grupos.primarios.find(col => col.anio === item.anio)?.columna],
        ),
        moa: millonesOpex(
          fila[grupos.moa.find(col => col.anio === item.anio)?.columna],
        ),
        moi: millonesOpex(
          fila[grupos.moi.find(col => col.anio === item.anio)?.columna],
        ),
        combustibles: millonesOpex(
          fila[
            grupos.combustibles.find(col => col.anio === item.anio)?.columna
          ],
        ),
      }
    }
    filasDatos.push({ ...clasificada, valores })
  }

  if (!filasDatos.some(fila => fila.tipo === 'total')) {
    throw new Error(`Missing national total in rubros sheet ${hoja}`)
  }

  return {
    hoja,
    anios: grupos.total.map(item => ({
      anio: item.anio,
      provisorio: item.provisorio,
    })),
    filas: filasDatos,
  }
}

function parsearHojaProductos(filas, hoja) {
  const filaEncabezado = indiceFila(filas, fila => {
    const clave = claveCelda(fila[0])
    return clave === 'provincias subrubros' || clave === 'provincias'
  })
  if (filaEncabezado < 0) {
    throw new Error(`Missing product header in sheet ${hoja}`)
  }

  let columnas = []
  for (
    let i = filaEncabezado;
    i < Math.min(filas.length, filaEncabezado + 4);
    i++
  ) {
    const candidatas = bloqueAniosValores(filas[i] || [])
    if (candidatas.length >= 2) {
      columnas = candidatas
      break
    }
  }
  if (!columnas.length) {
    throw new Error(`Missing year headers in products sheet ${hoja}`)
  }

  const series = []
  let actual = null
  for (let i = filaEncabezado + 1; i < filas.length; i++) {
    const fila = filas[i] || []
    const etiqueta = textoCelda(fila[0])
    if (!etiqueta) continue
    if (esFilaPie(etiqueta)) break

    const clasificada = clasificarFilaOpex('', etiqueta, { exacto: true })
    if (clasificada && clasificada.tipo !== 'region') {
      actual = {
        ...clasificada,
        total: {},
        productos: [],
      }
      for (const item of columnas) {
        actual.total[item.anio] = millonesOpex(fila[item.columna])
      }
      series.push(actual)
      continue
    }

    if (!actual) continue
    const producto = {
      productoId: slugOpex(etiqueta),
      producto: etiqueta,
      valores: {},
    }
    for (const item of columnas) {
      producto.valores[item.anio] = millonesOpex(fila[item.columna])
    }
    actual.productos.push(producto)
  }

  return {
    hoja,
    anios: columnas.map(item => ({
      anio: item.anio,
      provisorio: item.provisorio,
    })),
    series,
  }
}

function parsearHojaSemestral(filas, hoja) {
  const filaEncabezado = indiceFila(filas, esEncabezadoRegionProvincia)
  if (filaEncabezado < 0) {
    throw new Error(`Missing semester header in sheet ${hoja}`)
  }
  const encabezado = filas[filaEncabezado] || []
  let columnaRegion = encabezado.findIndex(celda =>
    claveCelda(celda).startsWith('regiones economicas'),
  )
  let columnaProvincia = encabezado.findIndex(
    celda => claveCelda(celda) === 'provincias',
  )
  if (columnaRegion < 0) columnaRegion = 0
  if (columnaProvincia < 0) columnaProvincia = 1

  let columnas = []
  for (
    let i = filaEncabezado;
    i < Math.min(filas.length, filaEncabezado + 4);
    i++
  ) {
    const candidatas = bloqueAniosValores(filas[i] || [])
    if (candidatas.length >= 2) {
      columnas = candidatas
      break
    }
  }
  if (!columnas.length) {
    throw new Error(`Missing semester years in sheet ${hoja}`)
  }

  const filasDatos = []
  for (let i = filaEncabezado + 1; i < filas.length; i++) {
    const fila = filas[i] || []
    const etiqueta = primeraEtiqueta(fila)
    if (esFilaPie(etiqueta) || esFilaPie(fila[0]) || esFilaPie(fila[1])) break
    const { region, provincia } = etiquetaFilaRegionProvincia(
      fila,
      columnaRegion,
      columnaProvincia,
    )
    const clasificada = clasificarFilaOpex(region, provincia)
    if (!clasificada) continue
    const valores = {}
    for (const item of columnas) {
      valores[item.anio] = millonesOpex(fila[item.columna])
    }
    filasDatos.push({ ...clasificada, valores })
  }

  return {
    hoja,
    anios: columnas.map(item => ({
      anio: item.anio,
      provisorio: item.provisorio,
    })),
    filas: filasDatos,
  }
}

function parsearHojaDestinos(filas, hoja) {
  const filaEncabezado = indiceFila(filas, esEncabezadoRegionProvincia)
  if (filaEncabezado < 0) {
    throw new Error(`Missing destination header in sheet ${hoja}`)
  }
  const encabezado = filas[filaEncabezado] || []
  let columnaRegion = encabezado.findIndex(celda =>
    claveCelda(celda).startsWith('regiones economicas'),
  )
  let columnaProvincia = encabezado.findIndex(
    celda => claveCelda(celda) === 'provincias',
  )
  if (columnaRegion < 0) columnaRegion = 0
  if (columnaProvincia < 0) columnaProvincia = 1

  const columnaTotal = encabezado.findIndex(
    celda => claveCelda(celda) === 'total',
  )
  const destinos = []
  for (let columna = 0; columna < encabezado.length; columna++) {
    if (columna === columnaRegion || columna === columnaProvincia) continue
    if (columna === columnaTotal) continue
    const nombre = textoCelda(encabezado[columna]).replace(/\s*\(\d+\)\s*$/, '')
    if (!nombre) continue
    destinos.push({
      columna,
      id: slugOpex(nombre),
      nombre,
    })
  }
  if (!destinos.length) {
    throw new Error(`Missing destination columns in sheet ${hoja}`)
  }

  const titulo = textoCelda(filas[0]?.[0])
  const anioHoja = Number((hoja.match(/(\d{4})/) || [])[1])
  const anioTitulo = Number((titulo.match(/(\d{4})/) || [])[1])
  const anio = anioTitulo || anioHoja
  if (!anio) {
    throw new Error(`Missing destination year in sheet ${hoja}`)
  }

  const filasDatos = []
  for (let i = filaEncabezado + 1; i < filas.length; i++) {
    const fila = filas[i] || []
    const etiqueta = primeraEtiqueta(fila)
    if (esFilaPie(etiqueta) || esFilaPie(fila[0]) || esFilaPie(fila[1])) break
    const { region, provincia } = etiquetaFilaRegionProvincia(
      fila,
      columnaRegion,
      columnaProvincia,
    )
    const clasificada = clasificarFilaOpex(region, provincia)
    if (!clasificada) continue
    const valores = {}
    for (const destino of destinos) {
      valores[destino.id] = millonesOpex(fila[destino.columna])
    }
    filasDatos.push({
      ...clasificada,
      total: columnaTotal >= 0 ? millonesOpex(fila[columnaTotal]) : null,
      valores,
    })
  }

  return {
    hoja,
    anio,
    periodo: `${anio}-S1`,
    destinos: destinos.map(({ id, nombre }) => ({ id, nombre })),
    filas: filasDatos,
  }
}

function nombreHoja(libro, predicado) {
  return libro.SheetNames.find(nombre => predicado(nombre)) || null
}

export function parsearLibroTotalesOpex(buffer) {
  const libro = leerLibroOpex(buffer)
  return hojasBloqueAnual(libro).map(hoja =>
    parsearHojaTotales(filasDeHoja(libro, hoja), hoja),
  )
}

export function parsearLibroRubrosOpex(buffer) {
  const libro = leerLibroOpex(buffer)
  return hojasBloqueAnual(libro).map(hoja =>
    parsearHojaRubros(filasDeHoja(libro, hoja), hoja),
  )
}

export function parsearLibroProductosOpex(buffer) {
  const libro = leerLibroOpex(buffer)
  return hojasBloqueAnual(libro).map(hoja =>
    parsearHojaProductos(filasDeHoja(libro, hoja), hoja),
  )
}

export function parsearLibroAnexoOpex(buffer) {
  const libro = leerLibroOpex(buffer)
  const hojaSemestre = nombreHoja(libro, nombre =>
    /region-prov .*semestre/i.test(nombre),
  )
  if (!hojaSemestre) {
    throw new Error('Missing semester province sheet in OPEX annex')
  }
  const hojasZonas = libro.SheetNames.filter(nombre =>
    /^OP-Zonas \d{4}$/i.test(nombre.trim()),
  )
  if (!hojasZonas.length) {
    throw new Error('Missing OP-Zonas sheets in OPEX annex')
  }

  return {
    semestral: parsearHojaSemestral(
      filasDeHoja(libro, hojaSemestre),
      hojaSemestre,
    ),
    destinos: hojasZonas
      .map(hoja => parsearHojaDestinos(filasDeHoja(libro, hoja), hoja))
      .sort((a, b) => a.anio - b.anio),
  }
}
