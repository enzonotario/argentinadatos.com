import { format } from 'date-fns'
import { existeRuta, leerRuta } from '@/utils/rutas.js'
import {
  extraerIndiceCer,
  BCRA_CER_DESDE,
} from '@/finanzas/indices/cer/extraccion/extraerIndiceCer.js'
import { guardarIndiceCer } from '@/finanzas/indices/cer/guardado/guardarIndiceCer.js'
import { extraerEjecucionProvincial } from '@/finanzas/provincias/ejecucion/extraccion/extraerEjecucionProvincial.js'
import {
  guardarEjecucionProvincial,
  leerCerPublicado,
} from '@/finanzas/provincias/ejecucion/guardado/guardarEjecucionProvincial.js'

async function asegurarSerieCer() {
  const hoy = format(new Date(), 'yyyy-MM-dd')
  const publicado = existeRuta('/finanzas/indices/cer')
    ? leerRuta('/finanzas/indices/cer')
    : []
  const historiaIncompleta =
    !publicado?.length || publicado[0].fecha > BCRA_CER_DESDE
  const desde = historiaIncompleta
    ? BCRA_CER_DESDE
    : publicado[publicado.length - 1].fecha

  const items = await extraerIndiceCer(desde, hoy)
  await guardarIndiceCer(items)
  return leerCerPublicado()
}

export default async function ejecucionProvincialComando() {
  const cerItems = await asegurarSerieCer()
  const extraccion = await extraerEjecucionProvincial()
  return guardarEjecucionProvincial(extraccion, cerItems)
}

export async function cerComando() {
  return asegurarSerieCer()
}
