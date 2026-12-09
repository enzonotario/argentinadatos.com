import { scrapeWithFirecrawl } from '@/shared/extraction/firecrawl/scrapeWithFirecrawl.js'
import { logMensaje, logError, logGrupo } from '@/log.js'

export async function extraerIol() {
  const log = logGrupo({
    fuente: 'extraerIol',
    tipo: 'cuentaRemuneradaUsd',
  })

  try {
    const configuracion = {
      url: 'https://www.invertironline.com/productos/cuenta-remunerada-en-dolares',
      prompt:
        'Extrae la tasa de rendimiento anual (TNA) de la cuenta remunerada en dólares de IOL. Para la tasa usa números decimales (por ejemplo 0.01 para 1%). Si la página no informa tope máximo de remuneración, no inventes un tope.',
      schema: {
        tasa: {
          type: 'number',
          description: 'Tasa de rendimiento anual en formato decimal',
        },
        tope: {
          type: 'number',
          description:
            'Monto máximo en dólares que se puede remunerar, si la página lo informa',
        },
      },
      required: ['tasa'],
    }

    logMensaje(
      log,
      'Iniciando extracción de cuenta remunerada USD de IOL',
    )

    const datos = await scrapeWithFirecrawl(log, configuracion)

    if (!datos || typeof datos.tasa !== 'number') {
      throw new Error('Datos inválidos de IOL: falta tasa')
    }

    return [
      {
        entidad: 'IOL',
        tasa: datos.tasa,
        tope: datos.tope || null,
      },
    ]
  } catch (error) {
    logError(log, error)
    logMensaje(log, 'Error al extraer datos de IOL', {
      errorMessage: error.message,
    })
    return []
  }
}
