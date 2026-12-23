import energiaCammesaComando from '@/energia/cammesa/energia.comando.js'
import embalsesComando, {
  enlazarEmbalsesEnIndiceEnergia,
} from '@/energia/aic/embalses.comando.js'

/**
 * CAMMESA and AIC captures share the energia cron. A failure in one source
 * must not skip the other.
 * @param {{ fetchImpl?: typeof fetch, ahora?: Date, forzarBackfill?: boolean }} [opciones]
 */
export default async function energiaComando(opciones = {}) {
  const errores = []

  try {
    await energiaCammesaComando(opciones)
  } catch (error) {
    console.error(
      'Energía: falló la captura CAMMESA; se continúa con AIC',
      error,
    )
    errores.push(error)
  }

  try {
    await embalsesComando(opciones)
  } catch (error) {
    console.error('Energía: falló la captura AIC; se conserva CAMMESA', error)
    errores.push(error)
  }

  try {
    enlazarEmbalsesEnIndiceEnergia()
  } catch (error) {
    console.error(
      'Energía: no se pudieron enlazar los embalses en el índice',
      error,
    )
  }

  if (errores.length === 1) throw errores[0]
  if (errores.length > 1) {
    throw new Error(
      `Energía: fallaron CAMMESA y AIC (${errores.map(e => e.message).join('; ')})`,
    )
  }
}
