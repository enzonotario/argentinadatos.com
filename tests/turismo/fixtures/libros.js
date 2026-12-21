import * as XLSX from 'xlsx'
import { deflateRawSync } from 'node:zlib'

function libroDesdeHojas(hojas) {
  const libro = XLSX.utils.book_new()
  for (const [nombre, filas] of Object.entries(hojas)) {
    XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet(filas), nombre)
  }
  return XLSX.write(libro, { type: 'buffer', bookType: 'xls' })
}

function crc32(buffer) {
  let crc = 0xffffffff
  for (const byte of buffer) {
    crc ^= byte
    for (let i = 0; i < 8; i++) {
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1
    }
  }
  return (crc ^ 0xffffffff) >>> 0
}

export function zipDesdeArchivos(archivos) {
  const locales = []
  const centrales = []
  let offset = 0
  for (const archivo of archivos) {
    const nombre = Buffer.from(archivo.nombre)
    const data = Buffer.from(archivo.buffer)
    const comprimido = deflateRawSync(data)
    const crc = crc32(data)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt16LE(8, 8)
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(comprimido.length, 18)
    local.writeUInt32LE(data.length, 22)
    local.writeUInt16LE(nombre.length, 26)
    const localFull = Buffer.concat([local, nombre, comprimido])
    locales.push(localFull)

    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(20, 4)
    central.writeUInt16LE(20, 6)
    central.writeUInt16LE(8, 10)
    central.writeUInt32LE(crc, 16)
    central.writeUInt32LE(comprimido.length, 20)
    central.writeUInt32LE(data.length, 24)
    central.writeUInt16LE(nombre.length, 28)
    central.writeUInt32LE(offset, 42)
    centrales.push(Buffer.concat([central, nombre]))
    offset += localFull.length
  }
  const centralDir = Buffer.concat(centrales)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(archivos.length, 8)
  eocd.writeUInt16LE(archivos.length, 10)
  eocd.writeUInt32LE(centralDir.length, 12)
  eocd.writeUInt32LE(offset, 16)
  return Buffer.concat([...locales, centralDir, eocd])
}

function hojaOyd({ titulo, viajeros, ocupHab, ocupPlazas, estadia }) {
  return [
    ['Oferta y demanda hotelera'],
    [titulo],
    [],
    ['Indicadores seleccionados', null, null, null, 2025],
    [null, null, null, null, 'Enero', null, 'Febrero', '*'],
    [],
    ['Viajeros (8)'],
    [null, 'Total', null, null, viajeros[0], null, viajeros[1]],
    ['Porcentaje de ocupación de las habitaciones o unidades (6)'],
    [null, 'Total', null, null, ocupHab[0], null, ocupHab[1]],
    ['Porcentaje de ocupación de plazas (7)'],
    [null, 'Total', null, null, ocupPlazas[0], null, ocupPlazas[1]],
    ['Duración de estadía promedio de los turistas (9)'],
    [null, 'Total', null, null, estadia[0], null, estadia[1]],
    ['Fuente: INDEC'],
  ]
}

function hojaDemanda({ titulo, viajeros, residentes, noResidentes, noches }) {
  return [
    ['Demanda hotelera'],
    [titulo],
    [],
    ['Indicadores', null, null, null, 2025],
    [null, null, null, null, 'Enero', null, 'Febrero'],
    [],
    ['Pernoctaciones', noches[0], null, null, noches[0], null, noches[1]],
    ['Residentes', null, null, null, noches[0] - 10, null, noches[1] - 10],
    ['No residentes', null, null, null, 10, null, 10],
    ['Viajeros', null, null, null, viajeros[0], null, viajeros[1]],
    ['Residentes', null, null, null, residentes[0], null, residentes[1]],
    ['No residentes', null, null, null, noResidentes[0], null, noResidentes[1]],
    ['Duración de estadía promedio', null, null, null, 2.5, null, 2.4],
    ['Fuente: INDEC'],
  ]
}

export function libroOydEohFixture() {
  return libroDesdeHojas({
    Indice: [['Total del país']],
    'Total país': hojaOyd({
      titulo: 'Total del país. Año 2025',
      viajeros: [300, 200],
      ocupHab: [40.126, 41.5],
      ocupPlazas: [30.1, 31.2],
      estadia: [2.5, 2.4],
    }),
    Reg_caba: hojaOyd({
      titulo: 'CABA. Año 2025',
      viajeros: [100, 80],
      ocupHab: [50, 51],
      ocupPlazas: [40, 41],
      estadia: [2.2, 2.1],
    }),
    Reg_ba: hojaOyd({
      titulo: 'Buenos Aires. Año 2025',
      viajeros: [200, 120],
      ocupHab: [35, 36],
      ocupPlazas: [25, 26],
      estadia: [2.8, 2.7],
    }),
    'Mar del Plata': hojaOyd({
      titulo: 'Mar del Plata. Año 2025',
      viajeros: [50, 's'],
      ocupHab: [20, '///'],
      ocupPlazas: [15, '-'],
      estadia: [3.1, 3],
    }),
  })
}

export function libroDemandaEohFixture() {
  return libroDesdeHojas({
    Indice: [['Total del país']],
    'Total país': hojaDemanda({
      titulo: 'Total del país. Año 2025',
      viajeros: [300, 200],
      residentes: [250, 160],
      noResidentes: [50, 40],
      noches: [750, 480],
    }),
    Reg_caba: hojaDemanda({
      titulo: 'CABA. Año 2025',
      viajeros: [100, 80],
      residentes: [70, 50],
      noResidentes: [30, 30],
      noches: [220, 168],
    }),
    Reg_ba: hojaDemanda({
      titulo: 'Buenos Aires. Año 2025',
      viajeros: [200, 120],
      residentes: [180, 110],
      noResidentes: [20, 10],
      noches: [530, 312],
    }),
    'Mar del Plata': hojaDemanda({
      titulo: 'Mar del Plata. Año 2025',
      viajeros: [50, null],
      residentes: [45, null],
      noResidentes: [5, null],
      noches: [155, null],
    }),
  })
}

export function zipEohFixture() {
  return zipDesdeArchivos([
    {
      nombre: 'eoh_dic25_demanda_cuadros.xls',
      buffer: libroDemandaEohFixture(),
    },
    { nombre: 'eoh_dic25_oyd_cuadros.xls', buffer: libroOydEohFixture() },
  ])
}

export function libroSaldoEtiFixture() {
  return libroDesdeHojas({
    Saldo: [
      ['Turismo internacional'],
      [],
      [],
      ['Período', 'Turismo receptivo', 'Turismo emisivo', 'Saldo'],
      [new Date(Date.UTC(2026, 8, 1)), 432206, 613054, -180848],
      [new Date(Date.UTC(2026, 9, 1)), 443378, 641651, -198273],
    ],
  })
}

export function htmlPaginaEohFixture() {
  return `
    <a href="../../ftp/cuadros/economia/EOH_cuadros_dic24.zip">2024</a>
    <a href="../../ftp/cuadros/economia/EOH_cuadros_dic25.zip">2025</a>
    <a href="../../ftp/cuadros/economia/serie_eoh_pernoctaciones.xlsx">serie</a>
  `
}

export function htmlPaginaEtiFixture() {
  return `
    <a href="../../ftp/cuadros/economia/serie_turismo_receptivo_emisivo.xlsx">saldo</a>
    <a href="../../ftp/cuadros/economia/serie_turismo_receptivo_total_vias.xlsx">rec</a>
    <a href="../../ftp/cuadros/economia/serie_turismo_emisivo_total_vias.xlsx">emi</a>
    <a href="../../ftp/cuadros/economia/series_eti_via_aerea.xlsx">aerea</a>
    <a href="/ftp/cuadros/economia/series_mensual_aeroparque_ezeiza_2026.xlsx">ezeiza</a>
    <a href="/ftp/cuadros/economia/eti25_serie_gastos_mensual.xlsx">gastos</a>
    <a href="/ftp/cuadros/economia/sh_tur_totalpasos_receptivo_1.xls">pais r</a>
    <a href="/ftp/cuadros/economia/sh_tur_totalpasos_emisivo_1.xls">pais e</a>
  `
}
