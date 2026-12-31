import { extraerInflaciones } from '@/finanzas/indices/inflacion/extraccion/extraerInflaciones.js'
import { guardarInflaciones } from '@/finanzas/indices/inflacion/guardado/guardarInflaciones.js'
import { extraerInflacionesInteranual } from '@/finanzas/indices/inflacion-interanual/extraccion/extraerInflacionesInteranual.js'
import { guardarInflacionesInteranual } from '@/finanzas/indices/inflacion-interanual/guardado/guardarInflacionesInteranual.js'
import { extraerPlazoFijo } from '@/finanzas/tasas/plazo-fijo/extraccion/extraerPlazoFijo.js'
import { guardarPlazoFijo } from '@/finanzas/tasas/plazo-fijo/guardado/guardarPlazoFijo.js'
import { extraerPlazoFijoUvaPagoPeriodico } from '@/finanzas/tasas/plazo-fijo-uva-pago-periodico/extraccion/extraerPlazoFijoUvaPagoPeriodico.js'
import { guardarPlazoFijoUvaPagoPeriodico } from '@/finanzas/tasas/plazo-fijo-uva-pago-periodico/guardado/guardarPlazoFijoUvaPagoPeriodico.js'
import { extraerPlazoFijoPrecancelable } from '@/finanzas/tasas/plazo-fijo-precancelable/extraccion/extraerPlazoFijoPrecancelable.js'
import { guardarPlazoFijoPrecancelable } from '@/finanzas/tasas/plazo-fijo-precancelable/guardado/guardarPlazoFijoPrecancelable.js'
import { extraerPlazoFijoUsd } from '@/finanzas/tasas/plazo-fijo-usd/extraccion/extraerPlazoFijoUsd.js'
import { guardarPlazoFijoUsd } from '@/finanzas/tasas/plazo-fijo-usd/guardado/guardarPlazoFijoUsd.js'
import { extraerTasasDepositos30Dias } from '@/finanzas/tasas/depositos-30-dias/extraccion/extraerTasasDepositos30Dias.js'
import { guardarTasasDepositos30Dias } from '@/finanzas/tasas/depositos-30-dias/guardado/guardarTasasDepositos30Dias.js'
import { extraerIndiceUVA } from '@/finanzas/indices/uva/extraccion/extraerIndiceUVA.js'
import { guardarIndiceUVA } from '@/finanzas/indices/uva/guardado/guardarIndiceUVA.js'
import { extraerIndiceCer } from '@/finanzas/indices/cer/extraccion/extraerIndiceCer.js'
import { guardarIndiceCer } from '@/finanzas/indices/cer/guardado/guardarIndiceCer.js'
import ejecucionProvincialComando from '@/finanzas/provincias/ejecucion/ejecucion.comando.js'
import presupuestoNacionalComando from '@/finanzas/presupuesto/presupuestoNacional.comando.js'
import proyectoPresupuestoComando from '@/finanzas/presupuesto/proyectoPresupuesto.comando.js'
import fci from '@/finanzas/fci/fci.comando.js'
import rendimientos from '@/finanzas/rendimientos/rendimientos.comando.js'
import riesgoPais from '@/finanzas/indices/riesgo-pais/riesgoPais.comando.js'
import { ejecutarCriptopesos } from '@/finanzas/criptopesos/criptopesos.comando.js'
import { extraerCreditosHipotecariosUva } from '@/finanzas/creditos/hipotecarios-uva/extraccion/extraerCreditosHipotecariosUva.js'
import { guardarCreditosHipotecariosUva } from '@/finanzas/creditos/hipotecarios-uva/guardado/guardarCreditosHipotecariosUva.js'
import { extraerPrestamosPersonales } from '@/finanzas/creditos/prestamos-personales/extraccion/extraerPrestamosPersonales.js'
import { guardarPrestamosPersonales } from '@/finanzas/creditos/prestamos-personales/guardado/guardarPrestamosPersonales.js'
import { extraerPrestamosPersonalesBcra } from '@/finanzas/creditos/prestamos-personales-bcra/extraccion/extraerPrestamosPersonalesBcra.js'
import { guardarPrestamosPersonalesBcra } from '@/finanzas/creditos/prestamos-personales-bcra/guardado/guardarPrestamosPersonalesBcra.js'
import ejecutarComisionesBancos from '@/finanzas/bancos/comisiones/comisiones-bancos.comando.js'
import remComando from '@/finanzas/rem/rem.comando.js'
import letrasComando from '@/finanzas/letras/letras.comando.js'
import ejecutarBonosCer from '@/finanzas/bonos-cer/bonosCer.comando.js'
import { subMonths, addMonths, format, subDays, addDays } from 'date-fns'

export async function cronFinanzas() {
  await inflacionMensual()
  await inflacionInteranual()
  await plazoFijo()
  await plazoFijoUvaPagoPeriodico()
  await plazoFijoPrecancelable()
  await plazoFijoUsd()
  await tasasDepositos30Dias()
  await indiceUVA()
  await indiceCer()
  await ejecucionProvincial()
  await presupuestoNacional()
  await presupuestoProyecto()
  await fci()
  await rendimientos()
  await riesgoPais()
  await ejecutarCriptopesos()
  await creditosHipotecariosUva()
  await prestamosPersonales()
  await prestamosPersonalesBcra()
  await ejecutarComisionesBancos()
  await rem()
  await letras()
  await ejecutarBonosCer()
}

async function inflacionMensual() {
  try {
    const hoy = new Date()

    const inflaciones = await extraerInflaciones(
      format(subMonths(hoy, 3), 'yyyy-MM-dd'),
      format(addMonths(hoy, 3), 'yyyy-MM-dd'),
    )

    await guardarInflaciones(inflaciones)
  } catch (error) {
    console.error('Error al extraer inflaciones mensuales', error)
  }
}

async function inflacionInteranual() {
  try {
    const hoy = new Date()

    const inflaciones = await extraerInflacionesInteranual(
      format(subMonths(hoy, 3), 'yyyy-MM-dd'),
      format(addMonths(hoy, 3), 'yyyy-MM-dd'),
    )

    await guardarInflacionesInteranual(inflaciones)
  } catch (error) {
    console.error('Error al extraer inflaciones interanuales', error)
  }
}

async function plazoFijo() {
  try {
    const tasas = await extraerPlazoFijo()

    await guardarPlazoFijo(tasas)
  } catch (error) {
    console.error('Error al extraer tasas de plazo fijo', error)
  }
}

async function plazoFijoUvaPagoPeriodico() {
  try {
    const proveedores = await extraerPlazoFijoUvaPagoPeriodico()

    await guardarPlazoFijoUvaPagoPeriodico(proveedores)
  } catch (error) {
    console.error(
      'Error al extraer tasas de plazo fijo UVA con pago periódico',
      error,
    )
  }
}

async function plazoFijoPrecancelable() {
  try {
    const proveedores = await extraerPlazoFijoPrecancelable()

    await guardarPlazoFijoPrecancelable(proveedores)
  } catch (error) {
    console.error('Error al extraer plazo fijo precancelable', error)
  }
}

async function plazoFijoUsd() {
  try {
    const items = await extraerPlazoFijoUsd()

    await guardarPlazoFijoUsd(items)
  } catch (error) {
    console.error('Error al extraer plazos fijos en dólares', error)
  }
}

async function tasasDepositos30Dias() {
  try {
    const hoy = new Date()

    const tasas = await extraerTasasDepositos30Dias(
      format(subDays(hoy, 7), 'yyyy-MM-dd'),
      format(addDays(hoy, 1), 'yyyy-MM-dd'),
    )

    await guardarTasasDepositos30Dias(tasas)
  } catch (error) {
    console.error('Error al extraer tasas de depositos a 30 dias', error)
  }
}

async function indiceUVA() {
  try {
    const hoy = new Date()

    const indices = await extraerIndiceUVA(
      format(subDays(hoy, 7), 'yyyy-MM-dd'),
      format(addDays(hoy, 1), 'yyyy-MM-dd'),
    )

    await guardarIndiceUVA(indices)
  } catch (error) {
    console.error('Error al extraer indice UVA', error)
  }
}

async function indiceCer() {
  try {
    const hoy = new Date()
    const indices = await extraerIndiceCer(
      format(subDays(hoy, 7), 'yyyy-MM-dd'),
      format(addDays(hoy, 1), 'yyyy-MM-dd'),
    )

    await guardarIndiceCer(indices)
  } catch (error) {
    console.error('Error al extraer indice CER', error)
  }
}

async function ejecucionProvincial() {
  try {
    await ejecucionProvincialComando()
  } catch (error) {
    console.error('Error al extraer ejecucion presupuestaria provincial', error)
  }
}

async function presupuestoNacional() {
  try {
    await presupuestoNacionalComando()
  } catch (error) {
    console.error('Error al extraer ejecucion del presupuesto nacional', error)
  }
}

async function presupuestoProyecto() {
  try {
    await proyectoPresupuestoComando()
  } catch (error) {
    console.error('Error al extraer proyecto de ley de presupuesto', error)
  }
}

async function creditosHipotecariosUva() {
  try {
    const datos = await extraerCreditosHipotecariosUva()

    await guardarCreditosHipotecariosUva(datos)
  } catch (error) {
    console.error('Error al extraer créditos hipotecarios UVA', error)
  }
}

async function prestamosPersonales() {
  try {
    const datos = await extraerPrestamosPersonales()

    await guardarPrestamosPersonales(datos)
  } catch (error) {
    console.error('Error al extraer préstamos personales', error)
  }
}

async function prestamosPersonalesBcra() {
  try {
    const datos = await extraerPrestamosPersonalesBcra()

    await guardarPrestamosPersonalesBcra(datos)
  } catch (error) {
    console.error('Error al extraer préstamos personales BCRA', error)
  }
}

async function rem() {
  try {
    await remComando()
  } catch (error) {
    console.error('Error al extraer REM', error)
  }
}

async function letras() {
  try {
    await letrasComando()
  } catch (error) {
    console.error('Error al extraer letras', error)
  }
}
