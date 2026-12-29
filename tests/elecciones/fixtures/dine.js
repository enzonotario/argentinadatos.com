import { crc32, deflateRawSync } from 'node:zlib'
import { Readable } from 'node:stream'

export const COLUMNAS = [
  'Año',
  'eleccion_tipo',
  'recuento_tipo',
  'padron_tipo',
  'distrito_id',
  'distrito_nombre',
  'seccion_id',
  'seccion_nombre',
  'circuito_id',
  'mesa_id',
  'mesa_tipo',
  'mesa_electores',
  'cargo_nombre',
  'agrupacion_id',
  'agrupacion_nombre',
  'lista_numero',
  'lista_nombre',
  'votos_tipo',
  'votos_cantidad',
  'cargo_id',
]

export function fila(cambios = {}) {
  return {
    Año: 2019,
    eleccion_tipo: 'PASO',
    recuento_tipo: 'PROVISORIO',
    padron_tipo: 'NORMAL',
    distrito_id: '02',
    distrito_nombre: 'BUENOS AIRES',
    seccion_id: '061',
    seccion_nombre: 'La Matanza',
    circuito_id: '0001 ',
    mesa_id: 1,
    mesa_tipo: 'NATIVOS',
    mesa_electores: 300,
    cargo_nombre: 'PRESIDENTE   ',
    agrupacion_id: '0136',
    agrupacion_nombre: 'FRENTE DE TODOS     ',
    lista_numero: 'A',
    lista_nombre: 'CELESTE Y BLANCA',
    votos_tipo: 'POSITIVO',
    votos_cantidad: 0,
    cargo_id: 1,
    ...cambios,
  }
}

export function csv(filas, columnas = COLUMNAS) {
  const linea = valores =>
    valores.map(valor => `"${String(valor).replaceAll('"', '""')}"`).join(',')
  return [
    linea(columnas),
    ...filas.map(item => linea(columnas.map(columna => item[columna] ?? ''))),
  ].join('\r\n')
}

export function flujo(texto) {
  const buffer = Buffer.from(texto)
  const mitad = Math.floor(buffer.length / 2)
  return Readable.from([buffer.subarray(0, mitad), buffer.subarray(mitad)])
}

export function zip(archivos) {
  const locales = []
  const centrales = []
  let desplazamiento = 0
  for (const [nombre, contenido] of Object.entries(archivos)) {
    const datos = Buffer.from(contenido)
    const comprimido = deflateRawSync(datos)
    const ruta = Buffer.from(nombre)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(8, 8)
    local.writeUInt32LE(crc32(datos), 14)
    local.writeUInt32LE(comprimido.length, 18)
    local.writeUInt32LE(datos.length, 22)
    local.writeUInt16LE(ruta.length, 26)
    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(8, 10)
    central.writeUInt32LE(crc32(datos), 16)
    central.writeUInt32LE(comprimido.length, 20)
    central.writeUInt32LE(datos.length, 24)
    central.writeUInt16LE(ruta.length, 28)
    central.writeUInt32LE(desplazamiento, 42)
    locales.push(local, ruta, comprimido)
    centrales.push(central, ruta)
    desplazamiento += 30 + ruta.length + comprimido.length
  }
  const directorio = Buffer.concat(centrales)
  const fin = Buffer.alloc(22)
  fin.writeUInt32LE(0x06054b50, 0)
  fin.writeUInt16LE(Object.keys(archivos).length, 8)
  fin.writeUInt16LE(Object.keys(archivos).length, 10)
  fin.writeUInt32LE(directorio.length, 12)
  fin.writeUInt32LE(desplazamiento, 16)
  return Buffer.concat([...locales, directorio, fin])
}

export const ORIGEN = {
  id: '2019-nacional-paso',
  anio: 2019,
  tipo: 'paso',
  recuento: 'provisorio',
  cargos: ['presidente'],
  gobernaciones: ['buenos-aires'],
  archivo: 'fixture.zip',
  url: 'https://example.test/fixture.zip',
}

const blanco = {
  agrupacion_id: '',
  agrupacion_nombre: '',
  lista_numero: '',
  lista_nombre: '',
  votos_tipo: 'EN BLANCO',
}
const gobernador = { cargo_id: 4, cargo_nombre: 'GOBERNADOR' }

export function filasFixture() {
  return [
    fila({ votos_cantidad: 60 }),
    fila({ lista_numero: 'B', lista_nombre: 'OTRA', votos_cantidad: 20 }),
    fila({
      agrupacion_id: '0135',
      agrupacion_nombre: 'JUNTOS POR EL CAMBIO',
      votos_cantidad: 100,
    }),
    fila({ ...blanco, votos_cantidad: 20 }),
    fila({ ...blanco, votos_tipo: 'NULO', votos_cantidad: 10 }),
    // Same mesa number in another section is a different mesa.
    fila({ seccion_id: '4', seccion_nombre: 'Avellaneda', votos_cantidad: 50 }),
    // A repeated mesa after other rows must not count electors twice.
    fila({
      ...blanco,
      padron_tipo: 'COMANDO',
      votos_tipo: 'COMANDO',
      votos_cantidad: 2,
    }),
    fila({ mesa_id: 2, votos_cantidad: 0 }),
    fila({
      distrito_id: 1,
      seccion_id: 1,
      seccion_nombre: 'Comuna 01',
      votos_cantidad: 30,
    }),
    fila({ mesa_id: 9001, mesa_tipo: 'EXTRANJEROS', votos_cantidad: 7 }),
    fila({ ...gobernador, votos_cantidad: 40 }),
    fila({
      ...gobernador,
      mesa_id: 9001,
      mesa_tipo: 'EXTRANJEROS',
      votos_cantidad: 5,
    }),
    fila({ cargo_id: 7, cargo_nombre: 'INTENDENTE', votos_cantidad: 99 }),
  ]
}
