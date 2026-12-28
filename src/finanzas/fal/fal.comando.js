import {
  agregarRegistroCnvFal,
  extraerAlternativasFal,
} from '@/finanzas/fal/extraccion/extraerAlternativasFal.js'
import {
  guardarAlternativasFal,
  leerAlternativasFal,
} from '@/finanzas/fal/guardado/guardarAlternativasFal.js'

export async function ejecutarAlternativasFal() {
  try {
    const anterior = leerAlternativasFal()
    const datos = await extraerAlternativasFal({
      registroCnvAnterior: anterior?.registroCnv,
    })
    await guardarAlternativasFal(datos)
  } catch (error) {
    console.error('Error al extraer alternativas FAL', error)
  }
}

/** Actualiza solo el registro de la CNV y conserva las alternativas comerciales. */
export async function ejecutarRegistroCnvFal() {
  try {
    const anterior = leerAlternativasFal()

    if (!Array.isArray(anterior?.alternativas)) {
      await ejecutarAlternativasFal()
      return
    }

    const datos = await agregarRegistroCnvFal(
      anterior,
      anterior.registroCnv ?? null,
    )
    await guardarAlternativasFal(datos)
  } catch (error) {
    console.error('Error al actualizar el registro CNV del FAL', error)
  }
}

export default ejecutarAlternativasFal
