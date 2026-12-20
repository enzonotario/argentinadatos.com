import { mkdir, open, readFile, stat, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import {
  JURISDICCIONES,
  archivoCuadroJurisdiccionEst,
  archivoCuadroJurisdiccionVivienda,
  archivoCuadroNacionalEst,
  archivoCuadroNacionalVivienda,
  urlCuadro,
} from '@/censo/2022/poblacion/catalogo.js'
import { descargarAArchivo } from '@/shared/extraction/descargarArchivo.js'

const CACHE_DIR = 'tmp/censo-2022-poblacion'
const CUADROS_EST = [1, 2, 3, 5]

async function cacheValido(destino) {
  try {
    const info = await stat(destino)
    if (info.size <= 1000) return false
    const archivo = await open(destino, 'r')
    try {
      const encabezado = Buffer.alloc(2)
      await archivo.read(encabezado, 0, 2, 0)
      return encabezado[0] === 0x50 && encabezado[1] === 0x4b
    } finally {
      await archivo.close()
    }
  } catch {
    return false
  }
}

async function descargarConReintento(url, destino, intentos = 4) {
  if (await cacheValido(destino)) return
  try {
    await unlink(destino)
  } catch {
    // Cache miss: download the official workbook.
  }

  let ultimoError = null
  for (let intento = 0; intento < intentos; intento++) {
    try {
      await descargarAArchivo(url, destino)
      return
    } catch (error) {
      ultimoError = error
      await new Promise(resolve => setTimeout(resolve, 800 * (intento + 1)))
    }
  }

  throw ultimoError
}

async function leerCuadro(archivo) {
  const destino = join(CACHE_DIR, archivo)
  await descargarConReintento(urlCuadro(archivo), destino)
  return readFile(destino)
}

export async function extraerCuadrosPoblacionCenso() {
  await mkdir(CACHE_DIR, { recursive: true })

  const nacional = {
    poblacion: await leerCuadro(archivoCuadroNacionalEst(1)),
    densidad: await leerCuadro(archivoCuadroNacionalEst(2)),
    sexo: await leerCuadro(archivoCuadroNacionalEst(3)),
    edad: await leerCuadro(archivoCuadroNacionalEst(5)),
    viviendas: await leerCuadro(archivoCuadroNacionalVivienda()),
  }

  const jurisdicciones = []
  for (const jurisdiccion of JURISDICCIONES) {
    const cuadros = {}
    for (const cuadro of CUADROS_EST) {
      cuadros[cuadro] = await leerCuadro(
        archivoCuadroJurisdiccionEst(jurisdiccion, cuadro),
      )
    }
    jurisdicciones.push({
      id: jurisdiccion.id,
      poblacion: cuadros[1],
      densidad: cuadros[2],
      sexo: cuadros[3],
      edad: cuadros[5],
      viviendas: await leerCuadro(
        archivoCuadroJurisdiccionVivienda(jurisdiccion),
      ),
    })
  }

  return { nacional, jurisdicciones }
}
