import { escribirRuta } from '@/utils/rutas.js'

export async function guardarComisionesBancos(payload) {
  return escribirRuta('/finanzas/bancos/comisiones', payload)
}
