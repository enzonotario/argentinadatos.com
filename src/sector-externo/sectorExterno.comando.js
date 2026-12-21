import { extraerLibroSectorExterno } from '@/sector-externo/extraccion/extraerSectorExterno.js'
import { construirSectorExterno } from '@/sector-externo/normalizacion/construirSectorExterno.js'
import { parsearLibroCin } from '@/sector-externo/parseo/parsearCin.js'
import { escribirRuta } from '@/utils/rutas.js'

export default async function sectorExternoComando({
  fetchImpl = fetch,
  ahora = new Date(),
} = {}) {
  const libros = await extraerLibroSectorExterno({ fetchImpl })
  const parseado = parsearLibroCin(libros.cin.buffer)
  const construido = construirSectorExterno(parseado, {
    actualizado: ahora.toISOString().slice(0, 10),
    urls: libros.urls,
  })

  escribirRuta('/sector-externo', construido.meta, true)
  escribirRuta('/sector-externo/meta', construido.meta, true)
  escribirRuta('/sector-externo/balanza-pagos', construido.balanzaPagos, true)
  if (construido.servicios.length) {
    escribirRuta(
      '/sector-externo/balanza-pagos/servicios',
      construido.servicios,
      true,
    )
  }
  escribirRuta('/sector-externo/deuda-externa', construido.deudaExterna, true)
  if (construido.posicionInversion.length) {
    escribirRuta(
      '/sector-externo/posicion-inversion',
      construido.posicionInversion,
      true,
    )
  }

  const ultimo = construido.meta.ultimoTrimestre.balanzaPagos
  const bp = construido.balanzaPagos.find(fila => fila.fecha === ultimo)
  const deuda = construido.deudaExterna.find(
    fila => fila.fecha === ultimo && fila.sectorId === 'total',
  )
  const pii = construido.posicionInversion.find(fila => fila.fecha === ultimo)

  console.log(
    `Sector externo: ${construido.balanzaPagos.length} trimestres de balanza, ${construido.deudaExterna.length} filas de deuda, ${construido.posicionInversion.length} de PII, ${construido.servicios.length} de servicios`,
  )
  if (bp) {
    console.log(
      `BP ${bp.fecha}: cuenta corriente ${bp.cuentaCorriente}, bienes ${bp.bienes}, servicios ${bp.servicios}, financiera ${bp.cuentaFinanciera}`,
    )
  }
  if (deuda) {
    console.log(`Deuda externa ${deuda.fecha}: total ${deuda.monto}`)
  }
  if (pii) {
    console.log(
      `PII ${pii.fecha}: activos ${pii.activos}, pasivos ${pii.pasivos}, neta ${pii.neta}`,
    )
  }
  console.log(`Sector externo fuente: ${libros.urls.cin}`)

  return construido
}
