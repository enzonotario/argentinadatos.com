import { extractWithAI } from '@/shared/extraction/ai/extractWithAI.js'
import { logMensaje, logError, logGrupo } from '@/log.js'

export async function extraerBna() {
  const log = logGrupo({
    fuente: 'extraerBna',
    tipo: 'cuentaRemuneradaUsd',
  })

  try {
    const configuracion = {
      url: 'https://www.bna.com.ar/home/cuentaremunerada',
      prompt:
        'Extrae la TNA (tasa nominal anual) y el tope máximo de la cuenta remunerada en dólares (caja de ahorro en dólares). Buscá el texto legal con "TASA NOMINAL ANUAL" / "(TNA)". Para la tasa usá decimal (ej. 1,50% → 0.015; 3.5% → 0.035). No uses la TEA. Si hay varios tramos de saldo, usá la TNA del tramo publicado para el saldo remunerado (no inventes tasas).',
      schema: {
        tasa: {
          type: 'number',
          description:
            'TNA en decimal (ej. 0.015 para 1,50%). No uses TEA ni porcentajes enteros.',
        },
        tope: {
          type: 'number',
          description: 'Monto máximo en dólares que se puede remunerar',
        },
      },
      required: ['tasa'],
    }

    const datos = await extractWithAI(log, configuracion)

    if (!datos || typeof datos.tasa !== 'number') {
      throw new Error('Datos inválidos de BNA: falta tasa')
    }

    return [
      {
        entidad: 'BNA',
        tasa: datos.tasa,
        tope: datos.tope || null,
      },
    ]
  } catch (error) {
    logError(log, error)
    logMensaje(log, 'Error al extraer datos de BNA', {
      errorMessage: error.message,
    })
    return []
  }
}
