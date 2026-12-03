import { extraerBelo } from '@/finanzas/criptopesos/extraccion/extraerBelo.js'
import { extraerCapyfi } from '@/finanzas/criptopesos/extraccion/extraerCapyfi.js'
import { extraerMorpho } from '@/finanzas/criptopesos/extraccion/extraerMorpho.js'
import { extraerRipio } from '@/finanzas/criptopesos/extraccion/extraerRipio.js'
import { guardarCriptopesos } from '@/finanzas/criptopesos/guardado/guardarCriptopesos.js'

export async function ejecutarCriptopesos() {
  try {
    const [belo, capyfi, ripio, morpho] = await Promise.all([
      extraerBelo(),
      extraerCapyfi(),
      extraerRipio(),
      extraerMorpho(),
    ])

    const datos = [...belo, ...capyfi, ...ripio, ...morpho]

    await guardarCriptopesos(datos)
  } catch (error) {
    console.error('Error al extraer criptopesos', error)
  }
}

export default ejecutarCriptopesos
