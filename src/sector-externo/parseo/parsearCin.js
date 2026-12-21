import * as XLSX from 'xlsx'
import { SERVICIOS_BP } from '@/sector-externo/catalogo.js'
import {
  claveCelda,
  esFilaPie,
  numeroCuentas,
  periodoDesdeEncabezado,
  textoCelda,
} from '@/sector-externo/parseo/valores.js'

export function leerLibroCin(buffer) {
  return XLSX.read(buffer, { type: 'buffer', cellDates: false })
}

function filasDeHoja(libro, nombre) {
  const hoja = libro.Sheets[nombre]
  if (!hoja) return []
  return XLSX.utils.sheet_to_json(hoja, {
    header: 1,
    raw: true,
    defval: null,
  })
}

function nombreHoja(libro, predicado) {
  return libro.SheetNames.find(nombre => predicado(claveCelda(nombre), nombre))
}

function columnasPeriodo(filas, opciones = {}) {
  let mejor = { indice: -1, columnas: [] }
  for (let i = 0; i < Math.min(filas.length, 8); i++) {
    const columnas = []
    for (let columna = 0; columna < (filas[i] || []).length; columna++) {
      const periodo = periodoDesdeEncabezado(filas[i][columna], opciones)
      if (!periodo) continue
      columnas.push({ columna, ...periodo })
    }
    if (columnas.length > mejor.columnas.length) {
      mejor = { indice: i, columnas }
    }
  }
  if (!mejor.columnas.length) {
    throw new Error('CIN sheet has no quarterly period headers')
  }
  return mejor
}

function etiquetaFila(fila) {
  for (const celda of fila || []) {
    const texto = textoCelda(celda)
    if (texto) return texto
  }
  return ''
}

function buscarFila(filas, predicado, desde = 0) {
  for (let i = desde; i < filas.length; i++) {
    const etiqueta = etiquetaFila(filas[i])
    if (!etiqueta || esFilaPie(etiqueta)) continue
    if (predicado(claveCelda(etiqueta), etiqueta)) return i
  }
  return -1
}

function valoresPorPeriodo(fila, columnas) {
  return columnas.map(periodo => ({
    ...periodo,
    valor: numeroCuentas(fila?.[periodo.columna]),
  }))
}

function parsearCuadroResumen(filas) {
  const { columnas } = columnasPeriodo(filas)
  const indices = {
    cuentaCorriente: buscarFila(
      filas,
      clave => clave === '1 cuenta corriente' || clave === 'cuenta corriente',
    ),
    bienes: buscarFila(
      filas,
      clave =>
        clave === '1 a a bienes' ||
        clave === 'bienes' ||
        clave.endsWith(' a bienes'),
    ),
    servicios: buscarFila(
      filas,
      clave =>
        clave === '1 a b servicios' || clave.startsWith('1 a b servicios'),
    ),
    ingresoPrimario: buscarFila(filas, clave =>
      clave.includes('ingreso primario'),
    ),
    ingresoSecundario: buscarFila(filas, clave =>
      clave.includes('ingreso secundario'),
    ),
    cuentaCapital: buscarFila(
      filas,
      clave =>
        clave.includes('cuenta de capital') || clave === 'cuenta capital',
    ),
    cuentaFinanciera: buscarFila(
      filas,
      clave => clave === '3 cuenta financiera' || clave === 'cuenta financiera',
    ),
    variacionReservas: buscarFila(
      filas,
      clave => clave.startsWith('3 5') && clave.includes('activos de reserva'),
    ),
    erroresOmisiones: buscarFila(filas, clave =>
      clave.includes('errores y omisiones'),
    ),
  }

  for (const [campo, indice] of Object.entries(indices)) {
    if (indice < 0) {
      throw new Error(`CIN Cuadro 1 is missing row ${campo}`)
    }
  }

  return columnas.map(periodo => {
    const fila = { ...periodo }
    for (const [campo, indice] of Object.entries(indices)) {
      fila[campo] = numeroCuentas(filas[indice]?.[periodo.columna])
    }
    return fila
  })
}

function servicioPorEtiqueta(etiqueta) {
  const clave = claveCelda(etiqueta)
  const porCodigo = [...SERVICIOS_BP]
    .sort((a, b) => b.codigo.length - a.codigo.length)
    .find(item => {
      const codigo = claveCelda(item.codigo)
      return clave === codigo || clave.startsWith(`${codigo} `)
    })
  if (porCodigo) return porCodigo
  return SERVICIOS_BP.find(item => clave === claveCelda(item.nombre)) || null
}

function parsearCuadroServicios(filas) {
  const { columnas } = columnasPeriodo(filas)
  const inicioIngresos = buscarFila(
    filas,
    clave =>
      clave === 'ingresos servicios' || clave.startsWith('ingresos servicios'),
  )
  const inicioEgresos = buscarFila(
    filas,
    clave =>
      clave === 'egresos servicios' || clave.startsWith('egresos servicios'),
  )
  const limiteSaldos = inicioIngresos > 0 ? inicioIngresos : filas.length

  const saldos = new Map()
  const creditos = new Map()
  const debitos = new Map()

  for (let i = 0; i < limiteSaldos; i++) {
    const etiqueta = etiquetaFila(filas[i])
    if (!etiqueta) continue
    const clave = claveCelda(etiqueta)
    if (clave.includes('saldo del comercio de servicios')) {
      saldos.set('total', valoresPorPeriodo(filas[i], columnas))
      continue
    }
    const servicio = servicioPorEtiqueta(etiqueta)
    if (servicio) saldos.set(servicio.id, valoresPorPeriodo(filas[i], columnas))
  }

  function cargarBloque(desde, hasta, destino) {
    if (desde < 0) return
    const fin = hasta > desde ? hasta : filas.length
    for (let i = desde + 1; i < fin; i++) {
      const etiqueta = etiquetaFila(filas[i])
      if (!etiqueta || esFilaPie(etiqueta)) continue
      const servicio = servicioPorEtiqueta(etiqueta)
      if (!servicio) continue
      destino.set(servicio.id, valoresPorPeriodo(filas[i], columnas))
    }
  }

  cargarBloque(inicioIngresos, inicioEgresos, creditos)
  cargarBloque(inicioEgresos, filas.length, debitos)

  if (!saldos.size) {
    throw new Error('CIN Cuadro 4 has no services balances')
  }

  const ids = ['total', ...SERVICIOS_BP.map(item => item.id)]
  const filasSalida = []
  for (const periodo of columnas) {
    for (const id of ids) {
      const saldo = saldos.get(id)?.find(item => item.fecha === periodo.fecha)
      if (!saldo && id !== 'total') continue
      const credito = creditos
        .get(id)
        ?.find(item => item.fecha === periodo.fecha)
      const debito = debitos.get(id)?.find(item => item.fecha === periodo.fecha)
      const catalogo = SERVICIOS_BP.find(item => item.id === id)
      filasSalida.push({
        fecha: periodo.fecha,
        anio: periodo.anio,
        trimestre: periodo.trimestre,
        provisorio: periodo.provisorio,
        servicioId: id,
        servicio: id === 'total' ? 'Total' : catalogo?.nombre || id,
        saldo: saldo?.valor ?? null,
        credito: id === 'total' ? null : (credito?.valor ?? null),
        debito: id === 'total' ? null : (debito?.valor ?? null),
      })
    }
  }
  return filasSalida
}

function parsearCuadroPii(filas) {
  const { columnas } = columnasPeriodo(filas, { anualComoQ4: true })
  const neta = buscarFila(
    filas,
    clave =>
      clave.includes('posicion de inversion internacional neta') ||
      clave.startsWith('b90'),
  )
  const activos = buscarFila(
    filas,
    clave => clave === 'a activos' || clave === 'activos',
  )
  const pasivos = buscarFila(
    filas,
    clave => clave === 'p pasivos' || clave === 'pasivos',
  )
  if (neta < 0 || activos < 0 || pasivos < 0) {
    throw new Error('CIN Cuadro 15 is missing PII totals')
  }

  const porFecha = new Map()
  for (const periodo of columnas) {
    const previa = porFecha.get(periodo.fecha)
    if (previa && !previa.anual) continue
    porFecha.set(periodo.fecha, {
      fecha: periodo.fecha,
      anio: periodo.anio,
      trimestre: periodo.trimestre,
      provisorio: periodo.provisorio,
      anual: periodo.anual,
      activos: numeroCuentas(filas[activos][periodo.columna]),
      pasivos: numeroCuentas(filas[pasivos][periodo.columna]),
      neta: numeroCuentas(filas[neta][periodo.columna]),
    })
  }
  return [...porFecha.values()].sort((a, b) => a.fecha.localeCompare(b.fecha))
}

function parsearCuadroDeuda(filas) {
  const { columnas } = columnasPeriodo(filas)
  const indices = {
    total: buscarFila(
      filas,
      clave =>
        clave.includes('saldo deuda extrena bruta') ||
        clave.includes('saldo deuda externa bruta') ||
        clave === 'total deuda externa bruta',
    ),
    'gobierno-general': buscarFila(
      filas,
      clave => clave === 'gobierno general',
    ),
    'banco-central': buscarFila(filas, clave => clave === 'banco central'),
    'sociedades-depositos': buscarFila(
      filas,
      clave =>
        clave.startsWith('sociedades captadoras de deposito') ||
        clave.startsWith('sociedades captadoras de depositos'),
    ),
    'otros-sectores': buscarFila(filas, clave => clave === 'otros sectores'),
    'inversion-directa': buscarFila(
      filas,
      clave =>
        clave.startsWith('inversion directa') &&
        clave.includes('credito entre empresas'),
    ),
  }

  if (indices['inversion-directa'] < 0) {
    indices['inversion-directa'] = buscarFila(filas, clave =>
      clave.startsWith('inversion directa'),
    )
  }

  for (const [sectorId, indice] of Object.entries(indices)) {
    if (indice < 0) {
      throw new Error(`CIN Cuadro 23 is missing sector ${sectorId}`)
    }
  }

  const filasSalida = []
  for (const periodo of columnas) {
    for (const [sectorId, indice] of Object.entries(indices)) {
      filasSalida.push({
        fecha: periodo.fecha,
        anio: periodo.anio,
        trimestre: periodo.trimestre,
        provisorio: periodo.provisorio,
        sectorId,
        monto: numeroCuentas(filas[indice][periodo.columna]),
      })
    }
  }
  return filasSalida
}

export function parsearLibroCin(buffer) {
  const libro = leerLibroCin(buffer)
  const hoja1 = nombreHoja(
    libro,
    clave => clave === 'cuadro 1' || clave.startsWith('cuadro 1 '),
  )
  const hoja4 = nombreHoja(
    libro,
    clave => clave === 'cuadro 4' || clave.startsWith('cuadro 4 '),
  )
  const hoja15 = nombreHoja(
    libro,
    clave => clave === 'cuadro 15' || clave.startsWith('cuadro 15 '),
  )
  const hoja23 = nombreHoja(
    libro,
    clave => clave === 'cuadro 23' || clave.startsWith('cuadro 23 '),
  )

  if (!hoja1) throw new Error('CIN workbook is missing Cuadro 1')
  if (!hoja23) throw new Error('CIN workbook is missing Cuadro 23')

  return {
    hojas: libro.SheetNames,
    balanzaPagos: parsearCuadroResumen(filasDeHoja(libro, hoja1)),
    servicios: hoja4 ? parsearCuadroServicios(filasDeHoja(libro, hoja4)) : [],
    posicionInversion: hoja15
      ? parsearCuadroPii(filasDeHoja(libro, hoja15))
      : [],
    deudaExterna: parsearCuadroDeuda(filasDeHoja(libro, hoja23)),
  }
}
