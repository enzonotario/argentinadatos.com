import { format } from 'date-fns'
import axios from 'axios'
import { logGrupo, logError } from '@/log.js'

const log = logGrupo({
  fuente: 'extraerVesseo',
  tipo: 'rendimientos',
})

export const VESSEO_URL = 'https://api.vesseoapp.com/yield/apy'

export async function extraerVesseo() {
  try {
    const respuesta = await axios.get(VESSEO_URL)
    const datos = respuesta.data

    if (datos?.apy === undefined || datos?.apy === null) {
      return []
    }

    const apy = Number(datos.apy) * 100

    if (!Number.isFinite(apy)) {
      return []
    }

    return [
      {
        moneda: datos.asset || 'USDC',
        apy,
        fecha: format(new Date(), 'yyyy-MM-dd'),
      },
    ]
  } catch (error) {
    logError(log, error)
    return []
  }
}
