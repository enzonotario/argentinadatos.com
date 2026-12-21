import {
  FUENTE_CEPAL_VAB,
  METODOLOGIA_CEPAL_VAB,
  PAGINA_CEPAL_VAB,
  UNIDAD_CEPAL_VAB,
} from '@/actividad/provincias/catalogo.js'
import {
  JURISDICCION_NO_DISTRIBUIDO,
  PROVINCIAS_VAB,
  TOTAL_NACIONAL,
} from '@/actividad/provincias/provincias.js'
import { redondear } from '@/actividad/provincias/parseo/valores.js'

function claveJurisdiccion(fila) {
  return `${fila.tipo}|${fila.provinciaId || ''}`
}

function ordenTipo(tipo) {
  return (
    {
      total: 0,
      provincia: 1,
      'no-distribuido': 2,
    }[tipo] ?? 9
  )
}

function compararVab(a, b) {
  if (a.anio !== b.anio) return a.anio - b.anio
  const tipo = ordenTipo(a.tipo) - ordenTipo(b.tipo)
  if (tipo) return tipo
  return String(a.provinciaId || '').localeCompare(String(b.provinciaId || ''))
}

function compararSectores(a, b) {
  if (a.anio !== b.anio) return a.anio - b.anio
  const idA =
    a.provinciaId || (a.provincia === TOTAL_NACIONAL.provincia ? '' : 'zz')
  const idB =
    b.provinciaId || (b.provincia === TOTAL_NACIONAL.provincia ? '' : 'zz')
  if (idA !== idB) return idA.localeCompare(idB)
  return a.sectorId.localeCompare(b.sectorId, 'es')
}

function estadoDe(mapa, clave) {
  return mapa.get(clave) ?? null
}

function acumular(mapa, clave, valor) {
  mapa.set(clave, (mapa.get(clave) || 0) + (valor || 0))
}

function variacion(actual, previo) {
  if (actual == null || previo == null || previo === 0) return null
  return redondear((actual / previo - 1) * 100, 4)
}

function participacion(valor, total) {
  if (valor == null || total == null || total === 0) return null
  return redondear((valor / total) * 100, 4)
}

export function construirVab(
  { actualizacion, registros },
  { actualizado } = {},
) {
  if (!registros?.length) {
    throw new Error('CEPAL VAB extraction produced no rows')
  }

  const sectoresCatalogo = new Map()
  const vabJur = new Map()
  const sectorJur = new Map()
  const ramaProv = new Map()
  const estadoAnio = new Map()
  const anios = new Set()

  for (const fila of registros) {
    anios.add(fila.anio)
    if (fila.estado) estadoAnio.set(fila.anio, fila.estado)
    sectoresCatalogo.set(fila.sectorId, fila.sector)

    const claveVab = `${fila.anio}|${claveJurisdiccion(fila)}`
    acumular(vabJur, claveVab, fila.valor)

    const claveSector = `${fila.anio}|${claveJurisdiccion(fila)}|${fila.sectorId}`
    acumular(sectorJur, claveSector, fila.valor)

    if (fila.tipo === 'provincia' && fila.provinciaId) {
      const claveRama = `${fila.provinciaId}|${fila.anio}|${fila.ramaId}`
      ramaProv.set(claveRama, {
        anio: fila.anio,
        ramaId: fila.ramaId,
        rama: fila.rama,
        sectorId: fila.sectorId,
        valor: redondear(fila.valor),
        estado: fila.estado,
      })
    }
  }

  const aniosOrdenados = [...anios].sort((a, b) => a - b)
  const jurisdicciones = [
    ...PROVINCIAS_VAB.map(provincia => ({
      tipo: 'provincia',
      provinciaId: provincia.id,
      provincia: provincia.nombre,
    })),
    { ...JURISDICCION_NO_DISTRIBUIDO },
  ]

  const vab = []
  const totalesPorAnio = new Map()
  for (const anio of aniosOrdenados) {
    let total = 0
    for (const jurisdiccion of jurisdicciones) {
      total += vabJur.get(`${anio}|${claveJurisdiccion(jurisdiccion)}`) || 0
    }
    totalesPorAnio.set(anio, total)
  }

  for (const anio of aniosOrdenados) {
    const total = totalesPorAnio.get(anio)
    const previo = totalesPorAnio.get(anio - 1)
    const estado = estadoDe(estadoAnio, anio)
    vab.push({
      anio,
      ...TOTAL_NACIONAL,
      valor: redondear(total),
      participacion: participacion(total, total),
      variacion: variacion(total, previo),
      estado,
    })
    for (const jurisdiccion of jurisdicciones) {
      const valor =
        vabJur.get(`${anio}|${claveJurisdiccion(jurisdiccion)}`) || 0
      const valorPrevio =
        vabJur.get(`${anio - 1}|${claveJurisdiccion(jurisdiccion)}`) ?? null
      vab.push({
        anio,
        tipo: jurisdiccion.tipo,
        provinciaId: jurisdiccion.provinciaId,
        provincia: jurisdiccion.provincia,
        valor: redondear(valor),
        participacion: participacion(valor, total),
        variacion: variacion(valor, valorPrevio),
        estado,
      })
    }
  }
  vab.sort(compararVab)

  const sectoresIds = [...sectoresCatalogo.keys()].sort((a, b) =>
    a.localeCompare(b, 'es'),
  )
  const sectores = []
  for (const anio of aniosOrdenados) {
    const estado = estadoDe(estadoAnio, anio)
    for (const sectorId of sectoresIds) {
      let totalSector = 0
      for (const jurisdiccion of jurisdicciones) {
        totalSector +=
          sectorJur.get(
            `${anio}|${claveJurisdiccion(jurisdiccion)}|${sectorId}`,
          ) || 0
      }
      sectores.push({
        anio,
        provinciaId: null,
        provincia: TOTAL_NACIONAL.provincia,
        sectorId,
        sector: sectoresCatalogo.get(sectorId),
        valor: redondear(totalSector),
        estado,
      })
      for (const provincia of PROVINCIAS_VAB) {
        const valor =
          sectorJur.get(`${anio}|provincia|${provincia.id}|${sectorId}`) || 0
        sectores.push({
          anio,
          provinciaId: provincia.id,
          provincia: provincia.nombre,
          sectorId,
          sector: sectoresCatalogo.get(sectorId),
          valor: redondear(valor),
          estado,
        })
      }
    }
  }
  sectores.sort(compararSectores)

  const ramasPorProvincia = {}
  for (const provincia of PROVINCIAS_VAB) {
    const ramas = [...ramaProv.entries()]
      .filter(([clave]) => clave.startsWith(`${provincia.id}|`))
      .map(([, fila]) => fila)
      .sort((a, b) => {
        if (a.anio !== b.anio) return a.anio - b.anio
        return a.ramaId.localeCompare(b.ramaId, 'es', { numeric: true })
      })
    ramasPorProvincia[provincia.id] = {
      provinciaId: provincia.id,
      provincia: provincia.nombre,
      ramas,
    }
  }

  const ultimoAnio = aniosOrdenados.at(-1)
  const resumen = {
    fuente: FUENTE_CEPAL_VAB,
    actualizado: actualizado || new Date().toISOString().slice(0, 10),
    actualizacion,
    metodologia: METODOLOGIA_CEPAL_VAB,
    unidad: UNIDAD_CEPAL_VAB,
    pagina: PAGINA_CEPAL_VAB,
    ultimoAnio,
    provincias: PROVINCIAS_VAB.map(({ id, nombre }) => ({ id, nombre })),
    sectores: sectoresIds.map(id => ({
      id,
      nombre: sectoresCatalogo.get(id),
    })),
  }

  return {
    resumen,
    vab,
    sectores,
    ramasPorProvincia,
    totalesPorAnio,
  }
}
