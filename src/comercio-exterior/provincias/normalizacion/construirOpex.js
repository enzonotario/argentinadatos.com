import {
  FUENTE_OPEX,
  METODOLOGIA_OPEX,
  PAGINA_OPEX,
  UNIDAD_OPEX,
} from '@/comercio-exterior/provincias/catalogo.js'
import {
  PROVINCIAS_OPEX,
  REGIONES_OPEX,
} from '@/comercio-exterior/provincias/provinciasOpex.js'
import { usdDesdeMillones } from '@/comercio-exterior/provincias/parseo/valores.js'

function claveFila(fila) {
  return `${fila.tipo}|${fila.provinciaId || ''}|${fila.provincia}`
}

function ordenTipo(tipo) {
  return (
    {
      total: 0,
      region: 1,
      provincia: 2,
      extranjero: 3,
      plataforma: 4,
      indeterminado: 5,
    }[tipo] ?? 9
  )
}

function compararFilas(a, b) {
  const anioA = a.anio ?? a.periodo
  const anioB = b.anio ?? b.periodo
  if (anioA !== anioB) return anioA < anioB ? -1 : 1
  const tipo = ordenTipo(a.tipo) - ordenTipo(b.tipo)
  if (tipo) return tipo
  return String(a.provinciaId || a.provincia).localeCompare(
    String(b.provinciaId || b.provincia),
    'es',
  )
}

function filaBase(fila) {
  return {
    tipo: fila.tipo,
    provinciaId: fila.provinciaId,
    provincia: fila.provincia,
    region: fila.region,
  }
}

function indexarHojas(hojas) {
  const porAnio = new Map()
  const provisorio = new Map()
  for (const hoja of hojas) {
    for (const item of hoja.anios) {
      provisorio.set(item.anio, item.provisorio)
    }
    for (const fila of hoja.filas) {
      for (const [anioTexto, valor] of Object.entries(fila.valores)) {
        const anio = Number(anioTexto)
        if (!porAnio.has(anio)) porAnio.set(anio, new Map())
        porAnio.get(anio).set(claveFila(fila), { fila, valor })
      }
    }
  }
  return { porAnio, provisorio }
}

export function construirOpex(
  { totales, rubros, productos, anexo },
  { actualizado } = {},
) {
  const indiceRubros = indexarHojas(rubros)
  const indiceTotales = indexarHojas(totales)
  const anios = [...indiceRubros.porAnio.keys()].sort((a, b) => a - b)
  if (!anios.length) {
    throw new Error('OPEX annual extraction produced no years')
  }

  const anual = []
  for (const anio of anios) {
    const filasRubro = indiceRubros.porAnio.get(anio)
    const filasTotal = indiceTotales.porAnio.get(anio) || new Map()
    const provisorio = Boolean(
      indiceRubros.provisorio.get(anio) || indiceTotales.provisorio.get(anio),
    )
    for (const { fila, valor } of filasRubro.values()) {
      const totalMillones =
        valor.total ?? filasTotal.get(claveFila(fila))?.valor ?? null
      anual.push({
        anio,
        ...filaBase(fila),
        total: usdDesdeMillones(totalMillones),
        primarios: usdDesdeMillones(valor.primarios),
        moa: usdDesdeMillones(valor.moa),
        moi: usdDesdeMillones(valor.moi),
        combustibles: usdDesdeMillones(valor.combustibles),
        provisorio,
      })
    }
  }
  anual.sort(compararFilas)

  const semestral = []
  for (const item of anexo.semestral.anios) {
    for (const fila of anexo.semestral.filas) {
      semestral.push({
        periodo: `${item.anio}-S1`,
        anio: item.anio,
        semestre: 1,
        ...filaBase(fila),
        total: usdDesdeMillones(fila.valores[item.anio]),
        provisorio: item.provisorio,
      })
    }
  }
  semestral.sort(compararFilas)

  const destinosCatalogo = new Map()
  const destinos = []
  const aniosProvisorios = new Set(
    anexo.semestral.anios
      .filter(item => item.provisorio)
      .map(item => item.anio),
  )
  for (const hoja of anexo.destinos) {
    for (const destino of hoja.destinos) {
      destinosCatalogo.set(destino.id, destino)
    }
    const provisorio = aniosProvisorios.has(hoja.anio)
    for (const fila of hoja.filas) {
      for (const destino of hoja.destinos) {
        destinos.push({
          periodo: hoja.periodo,
          anio: hoja.anio,
          semestre: 1,
          ...filaBase(fila),
          destinoId: destino.id,
          destino: destino.nombre,
          valor: usdDesdeMillones(fila.valores[destino.id]),
          provisorio,
        })
      }
    }
  }
  destinos.sort((a, b) => {
    if (a.periodo !== b.periodo) return a.periodo < b.periodo ? -1 : 1
    const filas = compararFilas(a, b)
    if (filas) return filas
    return a.destinoId.localeCompare(b.destinoId, 'es')
  })

  const productosPorProvincia = {}
  const productosCatalogo = new Map()
  for (const provincia of PROVINCIAS_OPEX) {
    productosPorProvincia[provincia.id] = {
      provinciaId: provincia.id,
      provincia: provincia.nombre,
      region: provincia.region,
      productos: [],
    }
  }

  const acumulado = new Map()
  for (const hoja of productos) {
    for (const item of hoja.anios) {
      for (const serie of hoja.series) {
        if (serie.tipo !== 'provincia' || !serie.provinciaId) continue
        for (const producto of serie.productos) {
          productosCatalogo.set(producto.productoId, producto.producto)
          const clave = `${serie.provinciaId}|${producto.productoId}|${item.anio}`
          acumulado.set(clave, {
            provinciaId: serie.provinciaId,
            anio: item.anio,
            productoId: producto.productoId,
            producto: producto.producto,
            valor: usdDesdeMillones(producto.valores[item.anio]),
            provisorio: item.provisorio,
          })
        }
      }
    }
  }

  for (const fila of acumulado.values()) {
    const { provinciaId, ...resto } = fila
    productosPorProvincia[provinciaId].productos.push(resto)
  }
  for (const detalle of Object.values(productosPorProvincia)) {
    detalle.productos.sort((a, b) => {
      if (a.anio !== b.anio) return a.anio - b.anio
      return a.productoId.localeCompare(b.productoId, 'es')
    })
  }

  const ultimoAnio = anios.at(-1)
  const ultimoSemestre = anexo.semestral.anios.at(-1)
  const ultimoDestino = anexo.destinos.at(-1)

  const resumen = {
    fuente: FUENTE_OPEX,
    actualizado: actualizado || new Date().toISOString().slice(0, 10),
    metodologia: METODOLOGIA_OPEX,
    unidad: UNIDAD_OPEX,
    pagina: PAGINA_OPEX,
    provincias: PROVINCIAS_OPEX.map(({ id, nombre, region }) => ({
      id,
      nombre,
      region,
    })),
    regiones: REGIONES_OPEX.map(({ id, nombre }) => ({ id, nombre })),
    destinos: [...destinosCatalogo.values()],
    productos: [...productosCatalogo.entries()]
      .sort((a, b) => a[0].localeCompare(b[0], 'es'))
      .map(([id, nombre]) => ({ id, nombre })),
    ultimo: {
      anio: ultimoAnio,
      semestre: ultimoSemestre ? `${ultimoSemestre.anio}-S1` : null,
      destinos: ultimoDestino ? ultimoDestino.periodo : null,
    },
  }

  return {
    resumen,
    anual,
    semestral,
    destinos,
    productosPorProvincia,
    totalesParseados: totales,
  }
}
