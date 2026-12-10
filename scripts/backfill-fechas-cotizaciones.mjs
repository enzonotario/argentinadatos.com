#!/usr/bin/env node
/**
 * Corrige carpetas diarias e índices históricos desplazados +1 día
 * (enzonotario/dolarapi.com#85 / argentinadatos.com#42).
 *
 * Uso: node scripts/backfill-fechas-cotizaciones.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import {
  FECHA_INICIO_DESPLAZAMIENTO,
  corregirHistoricoDesplazado,
  desplazarMapaPorFecha,
} from '../src/cotizaciones/backfill/corregirFechasDesplazadas.js'

const ROOT = path.resolve('datos/v1/cotizaciones')
const CASAS_DOLAR = [
  'blue',
  'bolsa',
  'contadoconliqui',
  'cripto',
  'mayorista',
  'oficial',
  'solidario',
  'tarjeta',
]
const MONEDAS = ['brl', 'clp', 'eur', 'usd', 'uyu']

function leerJson(archivo) {
  return JSON.parse(fs.readFileSync(archivo, 'utf8'))
}

function escribirJson(archivo, contenido) {
  fs.mkdirSync(path.dirname(archivo), { recursive: true })
  fs.writeFileSync(archivo, `${JSON.stringify(contenido, null, 2)}\n`)
}

function eliminarDirSiVacioHasta(base, dirFecha) {
  fs.rmSync(dirFecha, { recursive: true, force: true })

  let actual = path.dirname(dirFecha)
  while (actual.startsWith(base) && actual !== base) {
    if (fs.existsSync(actual) && fs.readdirSync(actual).length === 0) {
      fs.rmSync(actual, { recursive: true, force: true })
      actual = path.dirname(actual)
      continue
    }
    break
  }
}

/**
 * @param {string} baseDir directorio con árbol YYYY/MM/DD/index.json
 */
function cargarPorFecha(baseDir) {
  const porFecha = new Map()

  if (!fs.existsSync(baseDir)) {
    return porFecha
  }

  for (const anio of fs.readdirSync(baseDir)) {
    if (!/^\d{4}$/.test(anio)) {
      continue
    }

    const anioDir = path.join(baseDir, anio)
    if (!fs.statSync(anioDir).isDirectory()) {
      continue
    }

    for (const mes of fs.readdirSync(anioDir)) {
      const mesDir = path.join(anioDir, mes)
      if (!fs.statSync(mesDir).isDirectory()) {
        continue
      }

      for (const dia of fs.readdirSync(mesDir)) {
        const archivo = path.join(mesDir, dia, 'index.json')
        if (!fs.existsSync(archivo)) {
          continue
        }

        const fecha = `${anio}-${mes}-${dia}`
        if (fecha < FECHA_INICIO_DESPLAZAMIENTO) {
          continue
        }

        porFecha.set(fecha, leerJson(archivo))
      }
    }
  }

  return porFecha
}

function aplicarDesplazamientoDiario(baseDir, etiqueta) {
  const porFecha = cargarPorFecha(baseDir)
  if (porFecha.size === 0) {
    console.log(`· ${etiqueta}: sin fechas a corregir`)
    return { escritos: 0, eliminados: 0 }
  }

  const { corregido, eliminadas } = desplazarMapaPorFecha(porFecha)

  for (const [fecha, contenido] of corregido) {
    const [anio, mes, dia] = fecha.split('-')
    escribirJson(path.join(baseDir, anio, mes, dia, 'index.json'), contenido)
  }

  for (const fecha of eliminadas) {
    const [anio, mes, dia] = fecha.split('-')
    eliminarDirSiVacioHasta(baseDir, path.join(baseDir, anio, mes, dia))
  }

  console.log(
    `· ${etiqueta}: escritos=${corregido.size} eliminados=${eliminadas.length}`,
  )

  return { escritos: corregido.size, eliminados: eliminadas.length }
}

function corregirIndice(archivo, clave, etiqueta) {
  if (!fs.existsSync(archivo)) {
    console.log(`· ${etiqueta}: índice ausente`)
    return
  }

  const actual = leerJson(archivo)
  const corregido = corregirHistoricoDesplazado(actual, clave)
  escribirJson(archivo, corregido)
  console.log(
    `· ${etiqueta}: ${actual.length} → ${corregido.length} ítems`,
  )
}

function main() {
  console.log(
    `Backfill cotizaciones desde ${FECHA_INICIO_DESPLAZAMIENTO} (d ← d+1)`,
  )

  aplicarDesplazamientoDiario(path.join(ROOT, 'dolares'), 'dolares/')
  for (const casa of CASAS_DOLAR) {
    aplicarDesplazamientoDiario(
      path.join(ROOT, 'dolares', casa),
      `dolares/${casa}/`,
    )
  }

  aplicarDesplazamientoDiario(ROOT, 'cotizaciones/')
  for (const moneda of MONEDAS) {
    aplicarDesplazamientoDiario(path.join(ROOT, moneda), `cotizaciones/${moneda}/`)
  }

  corregirIndice(
    path.join(ROOT, 'dolares', 'index.json'),
    item => `${item.casa}|${item.fecha}`,
    'dolares/index.json',
  )
  for (const casa of CASAS_DOLAR) {
    corregirIndice(
      path.join(ROOT, 'dolares', casa, 'index.json'),
      item => item.fecha,
      `dolares/${casa}/index.json`,
    )
  }

  corregirIndice(
    path.join(ROOT, 'index.json'),
    item => `${item.moneda}|${item.fecha}`,
    'cotizaciones/index.json',
  )
  for (const moneda of MONEDAS) {
    corregirIndice(
      path.join(ROOT, moneda, 'index.json'),
      item => item.fecha,
      `cotizaciones/${moneda}/index.json`,
    )
  }

  console.log('Listo.')
}

main()
