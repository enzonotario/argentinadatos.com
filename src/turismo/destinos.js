import { DESTINOS_EOH, REGIONES_EOH, TOTAL_EOH } from '@/turismo/catalogo.js'
import { claveCelda } from '@/turismo/parseo/valores.js'

const DESTINO_POR_ALIAS = new Map()
for (const destino of DESTINOS_EOH) {
  DESTINO_POR_ALIAS.set(claveCelda(destino.nombre), destino)
  DESTINO_POR_ALIAS.set(destino.id.replace(/-/g, ' '), destino)
  for (const alias of destino.aliases) {
    DESTINO_POR_ALIAS.set(claveCelda(alias), destino)
  }
}

const REGION_POR_ALIAS = new Map()
for (const region of REGIONES_EOH) {
  REGION_POR_ALIAS.set(claveCelda(region.nombre), region)
  REGION_POR_ALIAS.set(region.id.replace(/-/g, ' '), region)
  for (const hoja of region.hojas) {
    REGION_POR_ALIAS.set(claveCelda(hoja), region)
  }
}

export function clasificarHojaEoh(nombreHoja, titulo = '') {
  const claveHoja = claveCelda(nombreHoja)
  const claveTitulo = claveCelda(titulo)
  if (
    claveHoja === 'indice' ||
    claveHoja === 'índice' ||
    claveHoja.startsWith('indice')
  ) {
    return { tipo: 'indice' }
  }
  if (
    TOTAL_EOH.hojas.includes(claveHoja) ||
    claveTitulo.startsWith('total pais') ||
    claveTitulo.startsWith('total del pais')
  ) {
    return { tipo: 'total', id: TOTAL_EOH.id, nombre: TOTAL_EOH.nombre }
  }

  const region =
    REGION_POR_ALIAS.get(claveHoja) ||
    REGION_POR_ALIAS.get(claveTitulo.replace(/ ano \d{4}$/, ''))
  if (
    region &&
    (claveHoja.startsWith('reg') ||
      claveTitulo.startsWith('region') ||
      claveTitulo.startsWith('caba') ||
      claveTitulo.startsWith('buenos aires'))
  ) {
    return {
      tipo: 'region',
      id: region.id,
      nombre: region.nombre,
      provincias: region.provincias,
    }
  }

  const destino =
    DESTINO_POR_ALIAS.get(claveHoja) ||
    DESTINO_POR_ALIAS.get(claveTitulo.replace(/ ano \d{4}$/, ''))
  if (destino) {
    return {
      tipo: 'destino',
      id: destino.id,
      nombre: destino.nombre,
      provinciaId: destino.provinciaId,
      regionId: destino.regionId,
    }
  }

  if (region) {
    return {
      tipo: 'region',
      id: region.id,
      nombre: region.nombre,
      provincias: region.provincias,
    }
  }

  return null
}

export function destinoPorId(id) {
  return DESTINOS_EOH.find(item => item.id === id) || null
}

export function regionPorId(id) {
  return REGIONES_EOH.find(item => item.id === id) || null
}
