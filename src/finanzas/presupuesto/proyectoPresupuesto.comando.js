import { existeRuta, leerRuta } from '@/utils/rutas.js'
import { extraerProyectoPresupuesto } from '@/finanzas/presupuesto/proyecto/extraccion/extraerProyectoPresupuesto.js'
import { guardarProyectoPresupuesto } from '@/finanzas/presupuesto/proyecto/guardado/guardarProyectoPresupuesto.js'

export default async function proyectoPresupuestoComando() {
  const cerItems = existeRuta('/finanzas/indices/cer')
    ? leerRuta('/finanzas/indices/cer')
    : []
  const extraccion = await extraerProyectoPresupuesto()
  return guardarProyectoPresupuesto(extraccion, cerItems)
}
