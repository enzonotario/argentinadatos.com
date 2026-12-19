import { existeRuta, escribirRuta } from '@/utils/rutas.js'
import { guardarSerieCronologicaSinDuplicados } from '@/finanzas/compartido/guardado/guardarSerieCronologica.js'

export async function guardarIndiceCer(items) {
  if (!existeRuta('/finanzas/indices/cer')) {
    escribirRuta('/finanzas/indices/cer', [])
  }

  return guardarSerieCronologicaSinDuplicados('/finanzas/indices/cer', items)
}
