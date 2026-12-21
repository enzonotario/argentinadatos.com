import { extraerLibrosTurismo } from '@/turismo/extraccion/extraerTurismo.js'
import { construirTurismo } from '@/turismo/normalizacion/construirTurismo.js'
import {
  filasMensualesEoh,
  parsearZipEoh,
} from '@/turismo/parseo/parsearEoh.js'
import {
  parsearEzeizaMensualEti,
  parsearGastosMensualEti,
  parsearPaisHistoricoEti,
  parsearSaldoEti,
  parsearViaAereaEti,
  parsearViasEti,
} from '@/turismo/parseo/parsearEti.js'
import { escribirRuta } from '@/utils/rutas.js'

function mesAnteriorAnio(fecha) {
  return `${Number(fecha.slice(0, 4)) - 1}${fecha.slice(4)}`
}

export default async function turismoComando({
  fetchImpl = fetch,
  ahora = new Date(),
} = {}) {
  const libros = await extraerLibrosTurismo({ fetchImpl })
  const eoh = libros.eohZips.flatMap(zip =>
    filasMensualesEoh(parsearZipEoh(zip.buffer)),
  )

  const internacional = [
    parsearSaldoEti(libros.etiSaldo.buffer),
    parsearViasEti(libros.etiReceptivoVias.buffer, 'receptivo'),
    parsearViasEti(libros.etiEmisivoVias.buffer, 'emisivo'),
    parsearViaAereaEti(libros.etiViaAerea.buffer),
    parsearPaisHistoricoEti(libros.etiReceptivoPais.buffer, 'receptivo'),
    parsearPaisHistoricoEti(libros.etiEmisivoPais.buffer, 'emisivo'),
    libros.etiGastosMensual
      ? parsearGastosMensualEti(libros.etiGastosMensual.buffer)
      : [],
    libros.etiEzeizaMensual
      ? parsearEzeizaMensualEti(libros.etiEzeizaMensual.buffer)
      : [],
  ]

  const construido = construirTurismo(
    { eoh, internacional },
    { actualizado: ahora.toISOString().slice(0, 10) },
  )

  escribirRuta('/turismo', construido.meta, true)
  escribirRuta('/turismo/meta', construido.meta, true)
  escribirRuta('/turismo/hoteleria/regiones', construido.regiones, true)
  escribirRuta('/turismo/hoteleria/destinos', construido.destinos, true)
  escribirRuta('/turismo/internacional', construido.internacional, true)

  const ultimoEoh = construido.meta.ultimoMes.hoteleriaRegiones
  const total = construido.regiones.find(
    fila => fila.fecha === ultimoEoh && fila.regionId === 'total',
  )
  const anterior = construido.regiones.find(
    fila =>
      fila.fecha === mesAnteriorAnio(ultimoEoh) && fila.regionId === 'total',
  )
  const yoy =
    total?.viajeros && anterior?.viajeros
      ? ((total.viajeros / anterior.viajeros - 1) * 100).toFixed(1)
      : null

  const ultimoEti = construido.meta.ultimoMes.internacional
  const receptivo = construido.internacional.find(
    fila =>
      fila.fecha === ultimoEti &&
      fila.tipo === 'receptivo' &&
      fila.pasoId === 'total-vias' &&
      !fila.origenId,
  )
  const emisivo = construido.internacional.find(
    fila =>
      fila.fecha === ultimoEti &&
      fila.tipo === 'emisivo' &&
      fila.pasoId === 'total-vias' &&
      !fila.origenId,
  )

  console.log(
    `Turismo: ${construido.regiones.length} filas de regiones, ${construido.destinos.length} de destinos, ${construido.internacional.length} internacionales`,
  )
  if (total) {
    console.log(
      `EOH ${ultimoEoh}: viajeros ${total.viajeros}, i.a. ${yoy}%, ocupación habitaciones ${total.ocupacionHabitaciones}`,
    )
  }
  if (receptivo && emisivo) {
    console.log(
      `ETI ${ultimoEti}: receptivo ${receptivo.turistas}, emisivo ${emisivo.turistas}, saldo ${emisivo.saldo ?? receptivo.turistas - emisivo.turistas}`,
    )
  }
  console.log(
    `Turismo fuentes: ${libros.urls.eohZips.map(item => item.url).join(', ')} | ${libros.urls.etiSaldo}`,
  )

  return construido
}
