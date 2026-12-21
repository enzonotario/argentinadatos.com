import {
  FUENTE_SECTOR_EXTERNO,
  METODOLOGIA_SECTOR_EXTERNO,
  PAGINA_CUENTAS_INTERNACIONALES,
  PAGINA_SECTOR_EXTERNO,
  SECTORES_DEUDA,
  SERVICIOS_BP,
  UNIDAD_SECTOR_EXTERNO,
  URL_METODOLOGIA,
} from '@/sector-externo/catalogo.js'
import { redondearMillones } from '@/sector-externo/parseo/valores.js'

const SECTOR_POR_ID = new Map(SECTORES_DEUDA.map(item => [item.id, item]))

function ultimoPeriodo(filas) {
  return filas.reduce(
    (max, fila) => (!max || fila.fecha > max ? fila.fecha : max),
    null,
  )
}

function primerPeriodo(filas) {
  return filas.reduce(
    (min, fila) => (!min || fila.fecha < min ? fila.fecha : min),
    null,
  )
}

function millones(valor) {
  return redondearMillones(valor)
}

export function construirSectorExterno(parseado, { actualizado, urls } = {}) {
  const balanzaPagos = (parseado.balanzaPagos || [])
    .map(fila => ({
      fecha: fila.fecha,
      anio: fila.anio,
      trimestre: fila.trimestre,
      cuentaCorriente: millones(fila.cuentaCorriente),
      bienes: millones(fila.bienes),
      servicios: millones(fila.servicios),
      ingresoPrimario: millones(fila.ingresoPrimario),
      ingresoSecundario: millones(fila.ingresoSecundario),
      cuentaCapital: millones(fila.cuentaCapital),
      cuentaFinanciera: millones(fila.cuentaFinanciera),
      erroresOmisiones: millones(fila.erroresOmisiones),
      variacionReservas: millones(fila.variacionReservas),
      provisorio: Boolean(fila.provisorio),
    }))
    .sort((a, b) => a.fecha.localeCompare(b.fecha))

  const serviciosBase = (parseado.servicios || []).map(fila => ({
    fecha: fila.fecha,
    anio: fila.anio,
    trimestre: fila.trimestre,
    servicioId: fila.servicioId,
    servicio: fila.servicio,
    saldo: millones(fila.saldo),
    credito: millones(fila.credito),
    debito: millones(fila.debito),
    provisorio: Boolean(fila.provisorio),
  }))
  const servicios = serviciosBase
    .map(fila => {
      if (fila.servicioId !== 'total') return fila
      const delPeriodo = serviciosBase.filter(
        item => item.fecha === fila.fecha && item.servicioId !== 'total',
      )
      const credito = delPeriodo.every(item => item.credito != null)
        ? millones(delPeriodo.reduce((acc, item) => acc + item.credito, 0))
        : fila.credito
      const debito = delPeriodo.every(item => item.debito != null)
        ? millones(delPeriodo.reduce((acc, item) => acc + item.debito, 0))
        : fila.debito
      return { ...fila, credito, debito }
    })
    .sort((a, b) => {
      if (a.fecha !== b.fecha) return a.fecha.localeCompare(b.fecha)
      if (a.servicioId === 'total') return -1
      if (b.servicioId === 'total') return 1
      return a.servicioId.localeCompare(b.servicioId, 'es')
    })

  const deudaExterna = (parseado.deudaExterna || [])
    .map(fila => ({
      fecha: fila.fecha,
      anio: fila.anio,
      trimestre: fila.trimestre,
      sectorId: fila.sectorId,
      sector: SECTOR_POR_ID.get(fila.sectorId)?.nombre || fila.sectorId,
      monto: millones(fila.monto),
      provisorio: Boolean(fila.provisorio),
    }))
    .sort((a, b) => {
      if (a.fecha !== b.fecha) return a.fecha.localeCompare(b.fecha)
      const ordenA = SECTORES_DEUDA.findIndex(item => item.id === a.sectorId)
      const ordenB = SECTORES_DEUDA.findIndex(item => item.id === b.sectorId)
      return ordenA - ordenB
    })

  const posicionInversion = (parseado.posicionInversion || [])
    .map(fila => ({
      fecha: fila.fecha,
      anio: fila.anio,
      trimestre: fila.trimestre,
      activos: millones(fila.activos),
      pasivos: millones(fila.pasivos),
      neta: millones(fila.neta),
      provisorio: Boolean(fila.provisorio),
    }))
    .sort((a, b) => a.fecha.localeCompare(b.fecha))

  if (!balanzaPagos.length) {
    throw new Error('INDEC balance of payments series is empty')
  }
  if (!deudaExterna.length) {
    throw new Error('INDEC external debt series is empty')
  }

  const meta = {
    fuente: FUENTE_SECTOR_EXTERNO,
    actualizado: actualizado || new Date().toISOString().slice(0, 10),
    unidad: UNIDAD_SECTOR_EXTERNO,
    metodologia: METODOLOGIA_SECTOR_EXTERNO,
    paginas: {
      cuentasInternacionales: PAGINA_CUENTAS_INTERNACIONALES,
      balanzaPagos: PAGINA_SECTOR_EXTERNO,
      metodologia: URL_METODOLOGIA,
    },
    archivo: urls?.cin || null,
    ultimoTrimestre: {
      balanzaPagos: ultimoPeriodo(balanzaPagos),
      servicios: ultimoPeriodo(servicios),
      deudaExterna: ultimoPeriodo(deudaExterna),
      posicionInversion: ultimoPeriodo(posicionInversion),
    },
    cobertura: {
      balanzaPagos: {
        desde: primerPeriodo(balanzaPagos),
        hasta: ultimoPeriodo(balanzaPagos),
      },
      servicios: {
        desde: primerPeriodo(servicios),
        hasta: ultimoPeriodo(servicios),
      },
      deudaExterna: {
        desde: primerPeriodo(deudaExterna),
        hasta: ultimoPeriodo(deudaExterna),
      },
      posicionInversion: {
        desde: primerPeriodo(posicionInversion),
        hasta: ultimoPeriodo(posicionInversion),
      },
    },
    sectoresDeuda: SECTORES_DEUDA,
    servicios: [
      { id: 'total', nombre: 'Total' },
      ...SERVICIOS_BP.map(({ id, nombre, codigo }) => ({ id, nombre, codigo })),
    ],
  }

  return {
    meta,
    balanzaPagos,
    servicios,
    deudaExterna,
    posicionInversion,
  }
}
