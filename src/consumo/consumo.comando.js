import { extraerLibrosConsumo } from '@/consumo/extraccion/extraerConsumo.js'
import { construirConsumo } from '@/consumo/normalizacion/construirConsumo.js'
import { parsearLibroAutoservicios } from '@/consumo/parseo/parsearEncuesta.js'
import { parsearLibroSupermercados } from '@/consumo/parseo/parsearEncuesta.js'
import { escribirRuta } from '@/utils/rutas.js'

export default async function consumoComando({
  fetchImpl = fetch,
  ahora = new Date(),
  cacheDir,
} = {}) {
  const libros = await extraerLibrosConsumo({
    fetchImpl,
    ...(cacheDir ? { cacheDir } : {}),
  })
  const supermercados = parsearLibroSupermercados(libros.supermercados.buffer)
  const autoservicios = parsearLibroAutoservicios(libros.autoservicios.buffer)
  const construido = construirConsumo(
    { supermercados, autoservicios },
    { actualizado: ahora.toISOString().slice(0, 10) },
  )

  escribirRuta('/consumo/supermercados', construido.meta, true)
  escribirRuta('/consumo/supermercados/ventas', construido.ventas, true)
  escribirRuta('/consumo/supermercados/provincias', construido.provincias, true)
  escribirRuta(
    '/consumo/autoservicios-mayoristas/ventas',
    construido.mayoristas,
    true,
  )

  const ultimo = construido.meta.ultimo
  console.log(
    `Supermercados: ${construido.ventas.length} meses, ${construido.meta.jurisdicciones.length} jurisdicciones, ${construido.provincias.length} filas provinciales, último ${construido.meta.periodoHasta}`,
  )
  if (ultimo) {
    console.log(
      `Supermercados ${ultimo.fecha}: corrientes ${ultimo.ventasCorrientes} miles de pesos, constantes ${ultimo.ventasConstantes}, variación real ${ultimo.variacionInteranualConstantes}%`,
    )
  }
  const ultimoMayorista = construido.mayoristas.at(-1)
  console.log(
    `Autoservicios mayoristas: ${construido.mayoristas.length} meses, último ${ultimoMayorista?.fecha}, corrientes ${ultimoMayorista?.ventasCorrientes} miles de pesos`,
  )

  return construido
}
