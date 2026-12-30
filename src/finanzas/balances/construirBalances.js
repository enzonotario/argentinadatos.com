import {
  factorUnidad,
  normalizarMonto,
  parsearNumero,
  tipoCuenta,
  usaPuntosDeMiles,
} from './cnv/montos.js'
import { FICHA_CNV } from './cnv/clienteCnv.js'

// Códigos de moneda de la CNV; los demás se publican sin traducir.
const MONEDAS = { 7: 'ARS', 36: 'USD', 112: 'EUR', 113: 'EUR' }
const CODIGO_MONEDA = { ARS: '7', USD: '36', EUR: '113' }
const SALTO_SOSPECHOSO = 100
const CODIGOS = {
  activo: '1999999',
  pasivo: '2399999',
  patrimonioNeto: '2299999',
}
const RESULTADO = '3049999'
const RESULTADO_FINAL = '3099999'
const PASIVO_MAS_PATRIMONIO = '2999999'

// Bancos y aseguradoras usan los mismos códigos para otros conceptos.
const INGRESOS =
  /^(INGRESOS DE ACTIVIDADES ORDINARIAS|VENTAS NETAS|INGRESOS OPERATIVOS)$/
const RESULTADO_OPERATIVO =
  /^(GANANCIA \(PERDIDA\) DE ACTIVIDADES OPERATIVAS|RESULTADO OPERATIVO)$/
const ESCALA_INCOHERENTE = 50
const RESULTADO_NETO = /^(GANANCIA \(PERDIDA\) DEL PERIODO|RESULTADO NETO$)/
const RESULTADO_DEL_EJERCICIO = /^GANANCIA \(PERDIDA\) DEL EJERCICIO$/
const RESULTADO_INTEGRAL =
  /^(RESULTADO INTEGRAL|RESULTADO NETO FINAL$|GANANCIA \(PERDIDA\) DEL EJERCICIO$)/

const redondear = valor => Math.round(valor * 10000) / 10000

function finDeMes(fecha) {
  const siguiente = new Date(`${fecha}T00:00:00Z`)
  siguiente.setUTCDate(siguiente.getUTCDate() + 1)
  return siguiente.getUTCDate() === 1
}

/**
 * En los formularios sin resultado integral (comerciales, pymes y seguros) la
 * cuenta final es la ganancia del ejercicio y la anterior, la ganancia ordinaria.
 */
function resultados(cuentas) {
  const segunRubro = (codigo, rubro) =>
    cuentas.find(c => c.codigo === codigo && rubro.test(c.rubro ?? ''))
      ?.monto ?? null
  return {
    resultado:
      segunRubro(RESULTADO_FINAL, RESULTADO_DEL_EJERCICIO) ??
      segunRubro(RESULTADO, RESULTADO_NETO),
    resultadoIntegral: segunRubro(RESULTADO_FINAL, RESULTADO_INTEGRAL),
  }
}

/**
 * El EBIT es el resultado operativo del estado de resultados. La CNV no publica
 * las amortizaciones del flujo de efectivo: se deducen de la diferencia entre el
 * EBITDA y el EBIT que informa la entidad, y se descartan si no son coherentes.
 */
function resultadosOperativos(cuentas, activo) {
  const cuenta = codigo => cuentas.find(c => c.codigo === codigo)
  const segunRubro = (codigo, rubro) => {
    const encontrada = cuenta(codigo)
    return rubro.test(encontrada?.rubro ?? '') ? encontrada.monto : null
  }
  const ingresos = segunRubro('3000100', INGRESOS)
  const ebit = segunRubro('3019999', RESULTADO_OPERATIVO)

  const ebitInformado = cuenta('8000003')?.monto || ebit
  const ebitdaInformado = cuenta('8000004')?.monto
  if (!ebit || !ebitdaInformado) return { ingresos, ebit, ebitda: null }

  const escala = Math.abs(ebitInformado / ebit)
  const amortizaciones = ebitdaInformado - ebitInformado
  // Las incluidas en el costo de ventas no figuran aparte: esta cuenta es un piso.
  // Se tolera la mitad porque algunas entidades excluyen parte de ellas del EBITDA.
  const minimo = Math.abs(cuenta('3011600')?.monto ?? 0) / 2
  const coherente =
    escala < ESCALA_INCOHERENTE &&
    escala > 1 / ESCALA_INCOHERENTE &&
    Math.abs(ebitdaInformado / ebit) > 1 / ESCALA_INCOHERENTE &&
    amortizaciones >= minimo &&
    amortizaciones <= activo
  return {
    ingresos,
    ebit,
    ebitda: coherente ? Math.round((ebit + amortizaciones) * 100) / 100 : null,
  }
}

function interpretar(presentacion) {
  const factor = factorUnidad(presentacion.unidad)
  const puntosDeMiles = usaPuntosDeMiles(
    presentacion.cuentas
      .filter(cuenta => tipoCuenta(cuenta.codigo) === 'monto')
      .map(cuenta => cuenta.monto ?? ''),
  )
  const cuentas = presentacion.cuentas.map(cuenta => {
    const tipo = tipoCuenta(cuenta.codigo)
    const esMonto = tipo === 'monto'
    const numero = parsearNumero(cuenta.monto, puntosDeMiles && esMonto)
    return {
      codigo: cuenta.codigo,
      rubro: cuenta.rubro,
      tipo,
      monto: esMonto ? normalizarMonto(numero, factor) : numero,
      montoOriginal: cuenta.monto,
    }
  })
  const monto = codigo =>
    cuentas.find(cuenta => cuenta.codigo === codigo)?.monto ?? null
  const informada = cuentas.some(
    ({ tipo, montoOriginal }) =>
      tipo === 'monto' && parsearNumero(montoOriginal, puntosDeMiles),
  )

  const resumen = Object.fromEntries(
    Object.entries(CODIGOS).map(([campo, codigo]) => [
      campo,
      informada ? monto(codigo) : null,
    ]),
  )
  Object.assign(
    resumen,
    informada
      ? resultados(cuentas)
      : { resultado: null, resultadoIntegral: null },
  )
  const { activo, pasivo, patrimonioNeto, resultado } = resumen
  Object.assign(
    resumen,
    informada
      ? resultadosOperativos(cuentas, activo)
      : { ingresos: null, ebit: null, ebitda: null },
  )
  resumen.roe =
    resultado !== null && patrimonioNeto > 0
      ? redondear(resultado / patrimonioNeto)
      : null
  resumen.roa =
    resultado !== null && activo > 0 ? redondear(resultado / activo) : null

  const advertencias = []
  if (!informada) advertencias.push('sin_cuentas')
  if (factor === null) advertencias.push('unidad_desconocida')
  // La unidad siempre se expresa en pesos: otra moneda suele ser un error de carga.
  if (presentacion.moneda && MONEDAS[presentacion.moneda] !== 'ARS') {
    advertencias.push('moneda_sospechosa')
  }
  if (
    cuentas.some(
      cuenta =>
        /\S/.test(cuenta.montoOriginal ?? '') &&
        !/^\s*(n\/?a|n\/?d)\s*$/i.test(cuenta.montoOriginal) &&
        parsearNumero(cuenta.montoOriginal, puntosDeMiles) === null,
    )
  ) {
    advertencias.push('monto_ilegible')
  }

  const tolerancia = Math.max(5 * (factor ?? 1), Math.abs(activo ?? 0) * 1e-5)
  const difiere = total =>
    total === null || Math.abs(total - activo) > tolerancia
  if (
    activo !== null &&
    difiere(
      pasivo === null || patrimonioNeto === null
        ? null
        : pasivo + patrimonioNeto,
    ) &&
    difiere(monto(PASIVO_MAS_PATRIMONIO))
  ) {
    advertencias.push('no_cuadra')
  }

  const { fechaCierre, fechaPublicacion } = presentacion
  if (!fechaCierre) {
    advertencias.push('sin_fecha_cierre')
  } else {
    if (presentacion.periodicidad !== 'especial' && !finDeMes(fechaCierre)) {
      advertencias.push('cierre_no_es_fin_de_mes')
    }
    if (fechaPublicacion && fechaCierre > fechaPublicacion.slice(0, 10)) {
      advertencias.push('cierre_posterior_a_publicacion')
    }
  }

  return { ...presentacion, cuentas, resumen, advertencias, informada }
}

// Sin fecha de cierre no se puede saber qué presentación reemplaza a cuál.
const clave = p =>
  p.fechaCierre
    ? [p.tipo, p.fechaCierre, p.periodicidad === 'especial'].join('|')
    : p.id

const recientePrimero = (a, b) =>
  (b.fechaPublicacion ?? '').localeCompare(a.fechaPublicacion ?? '') ||
  b.id - a.id

function marcarVigentes(presentaciones) {
  const grupos = Map.groupBy(presentaciones, clave)
  for (const grupo of grupos.values()) {
    const orden = [...grupo].sort(recientePrimero)
    const vigente = orden.find(p => p.informada) ?? orden[0]
    for (const p of grupo) p.vigente = p === vigente
  }
}

/** Advierte cuando el activo difiere de la mayoría de los cierres cercanos. */
function advertirUnidades(presentaciones) {
  const series = Map.groupBy(
    presentaciones.filter(p => p.fechaCierre && p.resumen.activo > 0),
    p => p.tipo,
  )
  for (const serie of series.values()) {
    const vigentes = serie
      .filter(p => p.vigente)
      .sort((a, b) => a.fechaCierre.localeCompare(b.fechaCierre))
    if (vigentes.length < 3) continue

    for (const p of serie) {
      const anteriores = vigentes.filter(v => v.fechaCierre < p.fechaCierre)
      const posteriores = vigentes.filter(v => v.fechaCierre > p.fechaCierre)
      const cercanos = [...anteriores.slice(-2), ...posteriores.slice(0, 2)]
      const distantes = cercanos.filter(v => {
        const razon = p.resumen.activo / v.resumen.activo
        return razon > SALTO_SOSPECHOSO || razon < 1 / SALTO_SOSPECHOSO
      })
      if (distantes.length > cercanos.length / 2) {
        p.advertencias.push('unidad_sospechosa')
      }
    }
  }
}

function publicarPresentacion(p) {
  return {
    id: p.id,
    tipo: p.tipo,
    fechaCierre: p.fechaCierre,
    fechaDesde: p.fechaDesde,
    fechaHasta: p.fechaHasta,
    periodicidad: p.periodicidad,
    fechaPublicacion: p.fechaPublicacion,
    formulario: p.formulario,
    norma: p.norma,
    moneda: MONEDAS[p.moneda] ?? p.moneda,
    unidadOriginal: p.unidad,
    vigente: p.vigente,
    advertencias: p.advertencias,
    ...p.resumen,
    enlace: p.guid ? `${FICHA_CNV}/${p.guid}` : null,
  }
}

function elegirUltimo(presentaciones) {
  const candidatas = presentaciones.filter(
    p =>
      p.vigente &&
      p.informada &&
      p.fechaCierre &&
      p.periodicidad !== 'especial' &&
      !p.advertencias.includes('cierre_posterior_a_publicacion'),
  )
  const cierre = candidatas
    .map(p => p.fechaCierre)
    .sort()
    .at(-1)
  const delCierre = candidatas.filter(p => p.fechaCierre === cierre)
  return delCierre.find(p => p.tipo === 'consolidado') ?? delCierre[0] ?? null
}

/** Arma los recursos públicos de una entidad a partir de sus presentaciones. */
export function construirEntidad(entidad, crudas) {
  const presentaciones = crudas.map(interpretar)
  marcarVigentes(presentaciones)
  advertirUnidades(presentaciones)
  presentaciones.sort(
    (a, b) =>
      (b.fechaCierre ?? '').localeCompare(a.fechaCierre ?? '') ||
      (a.tipo ?? '').localeCompare(b.tipo ?? '') ||
      recientePrimero(a, b),
  )

  const datos = {
    cuit: entidad.cuit,
    nombre: entidad.nombre,
    categoria: entidad.categoria,
    estado: entidad.estado,
  }
  const ultimo = elegirUltimo(presentaciones)

  return {
    entidad: {
      ...datos,
      cantidadPresentaciones: presentaciones.length,
      tipos: [
        ...new Set(presentaciones.map(p => p.tipo).filter(Boolean)),
      ].sort(),
      ultimoCierre: ultimo?.fechaCierre ?? null,
    },
    ultimo: ultimo && {
      cuit: entidad.cuit,
      nombre: entidad.nombre,
      ...publicarPresentacion(ultimo),
    },
    historial: {
      ...datos,
      presentaciones: presentaciones.map(publicarPresentacion),
    },
    detalles: presentaciones.map(p => ({
      cuit: entidad.cuit,
      nombre: entidad.nombre,
      ...publicarPresentacion(p),
      ...p.extras,
      cuentas: p.cuentas,
    })),
  }
}

/** Inversa de la publicación: recupera los datos crudos desde el detalle. */
export function presentacionDesdeDetalle(detalle) {
  const { empleados, cantidadAcciones, auditor, estudioAuditor } = detalle
  return {
    id: detalle.id,
    guid: detalle.enlace?.split('/').at(-1) ?? null,
    fechaPublicacion: detalle.fechaPublicacion,
    formulario: detalle.formulario,
    tipo: detalle.tipo,
    periodicidad: detalle.periodicidad,
    fechaCierre: detalle.fechaCierre,
    fechaDesde: detalle.fechaDesde,
    fechaHasta: detalle.fechaHasta,
    moneda: CODIGO_MONEDA[detalle.moneda] ?? detalle.moneda,
    unidad: detalle.unidadOriginal,
    norma: detalle.norma,
    extras: { empleados, cantidadAcciones, auditor, estudioAuditor },
    cuentas: detalle.cuentas.map(({ codigo, rubro, montoOriginal }) => ({
      codigo,
      rubro,
      monto: montoOriginal,
    })),
  }
}
