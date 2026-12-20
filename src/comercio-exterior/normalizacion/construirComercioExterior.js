import {
  FUENTE_COMERCIO_EXTERIOR,
  MESES_MENSUAL,
  METODOLOGIA_COMERCIO_EXTERIOR,
  UNIDAD_COMERCIO_EXTERIOR,
} from '@/comercio-exterior/catalogo.js'
import { isoDePais, paisesSinIso } from '@/comercio-exterior/paisesIso.js'

function texto(valor) {
  return String(valor ?? '')
    .replace(/\s+/g, ' ')
    .trim()
}

function redondear(valor) {
  return Math.round((valor + Number.EPSILON) * 100) / 100
}

function valorPublicado(valor, signo) {
  if (signo) return null
  if (valor == null || valor === '') return null
  const numero = Number(valor)
  return Number.isFinite(numero) ? numero : null
}

function periodoIso(fila) {
  const periodo = texto(fila.Periodo)
  if (/^\d{6}$/.test(periodo)) {
    return `${periodo.slice(0, 4)}-${periodo.slice(4, 6)}`
  }
  const anio = Number(fila.Anio)
  const mes = Number(fila.Mes)
  if (!Number.isInteger(anio) || !Number.isInteger(mes)) return null
  return `${anio}-${String(mes).padStart(2, '0')}`
}

function claveNomenclatura(filas, columna) {
  const mapa = new Map()
  for (const fila of filas) {
    if (fila.nombre_columna !== columna) continue
    mapa.set(texto(fila.codigo), texto(fila.codigo_descripcion))
  }
  return mapa
}

function sumar(mapa, clave, valor) {
  if (valor == null) return
  mapa.set(clave, (mapa.get(clave) || 0) + valor)
}

function partesPeriodo(periodo) {
  const [anio, mes] = periodo.split('-').map(Number)
  return { anio, mes }
}

function compararTexto(a, b) {
  return String(a).localeCompare(String(b), 'es')
}

export function construirComercioExterior(
  { nomenclaturas, exportaciones, importaciones },
  { actualizado } = {},
) {
  const nombresPais = claveNomenclatura(nomenclaturas, 'pais_cod')
  const nombresRubro = claveNomenclatura(nomenclaturas, 'rubro_cod')
  const nombresUso = claveNomenclatura(nomenclaturas, 'uso_economico_cod')

  const expPaisMes = new Map()
  const impPaisMes = new Map()
  const expPaisAnio = new Map()
  const impPaisAnio = new Map()
  const expRubroAnio = new Map()
  const impUsoAnio = new Map()
  const expPaisAnioRubro = new Map()
  const impPaisAnioUso = new Map()
  const mesesPorAnio = new Map()
  const paisesConComercio = new Set()
  const periodos = new Set()

  function registrarMes(anio, mes) {
    const actual = mesesPorAnio.get(anio) || 0
    if (mes > actual) mesesPorAnio.set(anio, mes)
  }

  for (const fila of exportaciones) {
    const periodo = periodoIso(fila)
    const paisId = texto(fila.pais_cod)
    const rubroId = texto(fila.rubro_cod)
    if (!periodo || !paisId) continue
    const { anio, mes } = partesPeriodo(periodo)
    const valor = valorPublicado(fila.valor_FOB, fila.valor_FOB_null)
    periodos.add(periodo)
    registrarMes(anio, mes)
    paisesConComercio.add(paisId)
    if (!nombresPais.has(paisId)) nombresPais.set(paisId, paisId)
    sumar(expPaisMes, `${periodo}|${paisId}`, valor)
    sumar(expPaisAnio, `${anio}|${paisId}`, valor)
    sumar(expRubroAnio, `${anio}|${rubroId}`, valor)
    sumar(expPaisAnioRubro, `${paisId}|${anio}|${rubroId}`, valor)
  }

  for (const fila of importaciones) {
    const periodo = periodoIso(fila)
    const paisId = texto(fila.pais_cod)
    const usoId = texto(fila.uso_economico_cod)
    if (!periodo || !paisId) continue
    const { anio, mes } = partesPeriodo(periodo)
    const valor = valorPublicado(fila.valor_CIF, fila.valor_CIF_null)
    periodos.add(periodo)
    registrarMes(anio, mes)
    paisesConComercio.add(paisId)
    if (!nombresPais.has(paisId)) nombresPais.set(paisId, paisId)
    sumar(impPaisMes, `${periodo}|${paisId}`, valor)
    sumar(impPaisAnio, `${anio}|${paisId}`, valor)
    sumar(impUsoAnio, `${anio}|${usoId}`, valor)
    sumar(impPaisAnioUso, `${paisId}|${anio}|${usoId}`, valor)
  }

  const periodosOrdenados = [...periodos].sort()
  if (!periodosOrdenados.length) {
    throw new Error('INDEC foreign trade extraction produced no periods')
  }

  const ultimoPeriodo = periodosOrdenados.at(-1)
  const { anio: ultimoAnio, mes: ultimoMes } = partesPeriodo(ultimoPeriodo)
  const anios = [...mesesPorAnio.keys()].sort((a, b) => a - b)
  const ultimoAnioCompleto =
    ultimoMes === 12
      ? ultimoAnio
      : anios.filter(anio => anio < ultimoAnio).at(-1) || null

  const paisesIds = [...new Set([...nombresPais.keys(), ...paisesConComercio])]
    .filter(Boolean)
    .sort(compararTexto)

  const paises = paisesIds.map(id => {
    const iso = isoDePais(id)
    return {
      id,
      nombre: nombresPais.get(id) || id,
      iso3: iso.iso3,
      iso2: iso.iso2,
    }
  })

  const rubros = [...nombresRubro.entries()]
    .sort((a, b) => compararTexto(a[0], b[0]))
    .map(([id, nombre]) => ({ id, nombre, tipo: 'exportacion' }))

  const usos = [...nombresUso.entries()]
    .sort((a, b) => compararTexto(a[0], b[0]))
    .map(([id, nombre]) => ({ id, nombre, tipo: 'importacion' }))

  const paisesAnio = new Set([
    ...[...expPaisAnio.keys()].map(clave => clave.split('|')[1]),
    ...[...impPaisAnio.keys()].map(clave => clave.split('|')[1]),
  ])

  const anual = []
  for (const anio of anios) {
    const mesHasta = mesesPorAnio.get(anio)
    const parcial = mesHasta < 12
    const ids = [...paisesAnio].sort(compararTexto)
    for (const paisId of ids) {
      const exportacionesAnio = expPaisAnio.get(`${anio}|${paisId}`)
      const importacionesAnio = impPaisAnio.get(`${anio}|${paisId}`)
      if (exportacionesAnio == null && importacionesAnio == null) continue
      const exp = redondear(exportacionesAnio || 0)
      const imp = redondear(importacionesAnio || 0)
      const fila = {
        anio,
        paisId,
        exportaciones: exp,
        importaciones: imp,
        saldo: redondear(exp - imp),
      }
      if (parcial) {
        fila.parcial = true
        fila.mesHasta = mesHasta
      }
      anual.push(fila)
    }
  }

  const periodosMensual = periodosOrdenados.slice(-MESES_MENSUAL)
  const mensual = []
  for (const periodo of periodosMensual) {
    const ids = new Set()
    for (const clave of expPaisMes.keys()) {
      if (clave.startsWith(`${periodo}|`))
        ids.add(clave.slice(periodo.length + 1))
    }
    for (const clave of impPaisMes.keys()) {
      if (clave.startsWith(`${periodo}|`))
        ids.add(clave.slice(periodo.length + 1))
    }
    for (const paisId of [...ids].sort(compararTexto)) {
      mensual.push({
        periodo,
        paisId,
        exportaciones: redondear(expPaisMes.get(`${periodo}|${paisId}`) || 0),
        importaciones: redondear(impPaisMes.get(`${periodo}|${paisId}`) || 0),
      })
    }
  }

  const rubrosAnual = []
  for (const anio of anios) {
    const mesHasta = mesesPorAnio.get(anio)
    const parcial = mesHasta < 12
    for (const rubro of rubros) {
      const valor = expRubroAnio.get(`${anio}|${rubro.id}`)
      if (valor == null) continue
      const fila = {
        anio,
        tipo: 'exportacion',
        rubroId: rubro.id,
        valor: redondear(valor),
      }
      if (parcial) {
        fila.parcial = true
        fila.mesHasta = mesHasta
      }
      rubrosAnual.push(fila)
    }
    for (const uso of usos) {
      const valor = impUsoAnio.get(`${anio}|${uso.id}`)
      if (valor == null) continue
      const fila = {
        anio,
        tipo: 'importacion',
        usoId: uso.id,
        valor: redondear(valor),
      }
      if (parcial) {
        fila.parcial = true
        fila.mesHasta = mesHasta
      }
      rubrosAnual.push(fila)
    }
  }

  const porPais = {}
  for (const paisId of [...paisesConComercio].sort(compararTexto)) {
    const iso = isoDePais(paisId)
    const bloques = []
    if (ultimoAnioCompleto != null) {
      bloques.push({ anio: ultimoAnioCompleto, parcial: false })
    }
    if (ultimoMes < 12) {
      bloques.push({
        anio: ultimoAnio,
        parcial: true,
        mesHasta: ultimoMes,
      })
    }

    const exportacionesPais = []
    const importacionesPais = []
    for (const bloque of bloques) {
      for (const rubro of rubros) {
        const valor = expPaisAnioRubro.get(
          `${paisId}|${bloque.anio}|${rubro.id}`,
        )
        if (valor == null) continue
        const fila = {
          anio: bloque.anio,
          rubroId: rubro.id,
          valor: redondear(valor),
        }
        if (bloque.parcial) {
          fila.parcial = true
          fila.mesHasta = bloque.mesHasta
        }
        exportacionesPais.push(fila)
      }
      for (const uso of usos) {
        const valor = impPaisAnioUso.get(`${paisId}|${bloque.anio}|${uso.id}`)
        if (valor == null) continue
        const fila = {
          anio: bloque.anio,
          usoId: uso.id,
          valor: redondear(valor),
        }
        if (bloque.parcial) {
          fila.parcial = true
          fila.mesHasta = bloque.mesHasta
        }
        importacionesPais.push(fila)
      }
    }

    porPais[paisId] = {
      paisId,
      nombre: nombresPais.get(paisId) || paisId,
      iso3: iso.iso3,
      iso2: iso.iso2,
      exportaciones: exportacionesPais,
      importaciones: importacionesPais,
    }
  }

  const resumen = {
    fuente: FUENTE_COMERCIO_EXTERIOR,
    actualizado: actualizado || new Date().toISOString().slice(0, 10),
    metodologia: METODOLOGIA_COMERCIO_EXTERIOR,
    unidad: UNIDAD_COMERCIO_EXTERIOR,
    paises,
    rubros,
    usos,
    ultimo: { periodo: ultimoPeriodo },
  }

  return {
    resumen,
    anual,
    mensual,
    rubrosAnual,
    porPais,
    sinIso: paisesSinIso(paisesIds),
    ultimoAnioCompleto,
    ultimoPeriodo,
  }
}
