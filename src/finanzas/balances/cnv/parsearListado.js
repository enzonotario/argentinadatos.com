const MESES = {
  ene: '01',
  feb: '02',
  mar: '03',
  abr: '04',
  may: '05',
  jun: '06',
  jul: '07',
  ago: '08',
  sep: '09',
  oct: '10',
  nov: '11',
  dic: '12',
}

const FORMULARIOS = [
  [/BANCOS/, 'bancos'],
  [/PYMES/, 'pymes'],
  [/SEGUROS/, 'seguros'],
  [/COMERCIALES/, 'comerciales'],
  [/NIIF/, 'niif'],
]

const PERIODICIDADES = {
  1: 'anual',
  2: 'semestral',
  3: 'trimestral',
  ANUAL: 'anual',
  SEMESTRAL: 'semestral',
  TRIMESTRAL: 'trimestral',
}

function limpiar(html) {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) =>
      String.fromCodePoint(parseInt(h, 16)),
    )
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
}

export function periodicidad(valor) {
  const clave = String(valor ?? '')
    .trim()
    .toUpperCase()
  if (!clave) return null
  return PERIODICIDADES[clave] ?? 'especial'
}

export function tipoBalance(valor) {
  const texto = String(valor ?? '').toLowerCase()
  if (texto.includes('consolidado')) return 'consolidado'
  if (texto.includes('individual')) return 'individual'
  return null
}

function fechaPublicacion(fecha, hora) {
  const partes = fecha.match(/^(\d{1,2}) ([a-záéíóú]{3})[a-z]*\.? (\d{4})$/i)
  const mes = partes && MESES[partes[2].toLowerCase()]
  if (!mes) return null
  const horario = /^\d{1,2}:\d{2}$/.test(hora) ? hora.padStart(5, '0') : '00:00'
  return `${partes[3]}-${mes}-${partes[1].padStart(2, '0')}T${horario}:00-03:00`
}

function fechaDescripcion(valor) {
  const iso = valor?.match(/^\d{4}-\d{2}-\d{2}/)
  if (iso) return iso[0]
  const corta = valor?.match(/^(\d{2})\/(\d{2})\/(\d{2}|\d{4})$/)
  if (!corta) return null
  return `${corta[3].length === 2 ? '20' : ''}${corta[3]}-${corta[2]}-${corta[1]}`
}

export function parsearDescripcion(descripcion) {
  const campo = nombre =>
    descripcion.match(new RegExp(`${nombre}:\\s*(.*?)\\s+-(?:\\s|$)`, 'i'))?.[1]
  const formulario = descripcion
    .toUpperCase()
    .match(/ESTADOS CONTABLES\s*-\s*(.*)$/)?.[1]

  return {
    formulario:
      FORMULARIOS.find(([patron]) => patron.test(formulario ?? ''))?.[1] ??
      'otro',
    norma: campo('NORMA CONTABLE') ?? null,
    tipo: tipoBalance(campo('TIPO BALANCE')),
    periodicidad: periodicidad(campo('PERIODICIDAD')),
    fechaCierre: fechaDescripcion(campo('FECHA CIERRE')),
  }
}

/** Presentaciones de estados contables listadas en la página de una empresa. */
export function parsearListado(html) {
  // La sección figura aunque no haya balances: sin ella no es la página esperada.
  if (!/Informaci\S{1,8}n Financiera/i.test(html)) {
    throw new Error('La página de la empresa no tiene el formato esperado')
  }

  const presentaciones = new Map()

  for (const fila of html.split(/<tr\b/i).slice(1)) {
    const reporte = fila.match(
      /Reportes\/EstadosContables\?presentacionId=(\d+)/i,
    )
    if (!reporte) continue

    const celdas = [...fila.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(m =>
      limpiar(m[1]),
    )
    const id = Number(reporte[1])
    presentaciones.set(id, {
      id,
      guid: fila.match(/publicview\/([\w-]+)/i)?.[1] ?? null,
      fechaPublicacion: fechaPublicacion(celdas[0] ?? '', celdas[1] ?? ''),
      ...parsearDescripcion(celdas[2] ?? ''),
    })
  }

  return [...presentaciones.values()]
}
