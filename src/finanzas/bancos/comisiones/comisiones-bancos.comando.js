import { extraerComisionesBancos } from '@/finanzas/bancos/comisiones/extraccion/extraerComisionesBancos.js'
import { guardarComisionesBancos } from '@/finanzas/bancos/comisiones/guardado/guardarComisionesBancos.js'

export async function ejecutarComisionesBancos() {
  try {
    const datos = await extraerComisionesBancos()
    await guardarComisionesBancos(datos)
  } catch (error) {
    // Se conserva el archivo existente.
    console.error('Error al extraer comisiones de bancos', error)
  }
}

export default ejecutarComisionesBancos
