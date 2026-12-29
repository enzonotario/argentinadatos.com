import { existsSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import {
  crearDirectorioTemporal,
  descargarAArchivo,
} from '@/shared/extraction/descargarArchivo.js'
import {
  crearColores,
  parsearAmbitos,
  parsearColores,
} from '@/elecciones/parseo/parsearAnexos.js'
import { parsearResultados } from '@/elecciones/parseo/parsearResultados.js'
import {
  abrirEntradaZip,
  listarEntradasZip,
} from '@/elecciones/parseo/zipFlujo.js'

function buscarEntrada(entradas, patron) {
  return entradas.find(
    entrada =>
      !entrada.nombre.includes('__MACOSX') &&
      /\.csv$/i.test(entrada.nombre) &&
      patron.test(entrada.nombre.split('/').pop()),
  )
}

export async function leerZipDine(ruta, origen) {
  const entradas = await listarEntradasZip(ruta)
  const resultados = buscarEntrada(entradas, /resultado/i)
  if (!resultados) throw new Error(`No results CSV in ${origen.archivo}`)

  const entradaColores = buscarEntrada(entradas, /color/i)
  const entradaAmbitos = buscarEntrada(entradas, /ambitos/i)

  const { colores, malformadas } = entradaColores
    ? await parsearColores(abrirEntradaZip(entradaColores))
    : { colores: crearColores(), malformadas: 0 }
  const ambitos = entradaAmbitos
    ? await parsearAmbitos(abrirEntradaZip(entradaAmbitos))
    : new Map()

  const { cargos, informe } = await parsearResultados(
    abrirEntradaZip(resultados),
    origen,
  )
  informe.coloresMalformados = malformadas
  return { cargos, informe, colores, ambitos }
}

// Uses a previously downloaded ZIP when directorio is given; otherwise
// downloads it to a temporary directory that is removed afterwards.
export async function extraerDine(origen, { directorio } = {}) {
  if (directorio) {
    const local = join(directorio, origen.archivo)
    if (existsSync(local)) return leerZipDine(local, origen)
  }

  const temporal = await crearDirectorioTemporal('argentinadatos-elecciones-')
  try {
    const destino = join(temporal, origen.archivo)
    await descargarAArchivo(origen.url, destino)
    return await leerZipDine(destino, origen)
  } finally {
    await rm(temporal, { recursive: true, force: true })
  }
}
