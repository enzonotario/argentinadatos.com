import geoComando from '@/geo/geo.comando.js'
import barriosPopularesComando from '@/geo/barrios-populares/barriosPopulares.comando.js'
import educacionCensoComando from '@/censo/2022/educacion/educacion.comando.js'
import hogaresCensoComando from '@/censo/2022/hogares/hogares.comando.js'
import poblacionCensoComando from '@/censo/2022/poblacion/poblacion.comando.js'
import trabajoCensoComando from '@/censo/2022/trabajo/trabajo.comando.js'
import eleccionesComando, {
  registroEleccionesComando,
} from '@/elecciones/elecciones.comando.js'
import encuestasComando from '@/elecciones/encuestas.comando.js'
import ephComando, {
  ingresosEphComando,
  mercadoEphComando,
  perfilEphComando,
  pobrezaEphComando,
} from '@/eph/eph.comando.js'
import ipcComando from '@/finanzas/indices/ipc/ipc.comando.js'
import preciosPromedioComando from '@/finanzas/indices/ipc/precios-promedio/preciosPromedio.comando.js'
import sipmComando from '@/finanzas/indices/sipm/sipm.comando.js'
import iccComando from '@/finanzas/indices/icc/icc.comando.js'
import canastasComando from '@/finanzas/indices/canastas/canastas.comando.js'
import comercioExteriorComando from '@/comercio-exterior/comercioExterior.comando.js'
import provinciasOpexComando from '@/comercio-exterior/provincias/provincias.comando.js'
import provinciasVabComando from '@/actividad/provincias/provincias.comando.js'
import emaeComando from '@/actividad/emae/emae.comando.js'
import ipiComando from '@/actividad/ipi/ipi.comando.js'
import isacComando from '@/actividad/isac/isac.comando.js'
import generacionIngresoComando from '@/actividad/generacion-ingreso/generacionIngreso.comando.js'
import consumoComando from '@/consumo/consumo.comando.js'
import turismoComando from '@/turismo/turismo.comando.js'
import sectorExternoComando from '@/sector-externo/sectorExterno.comando.js'
import balanceCambiarioComando from '@/sector-externo/balance-cambiario/balanceCambiario.comando.js'
import mercadoCambiosComando from '@/sector-externo/mercado-cambios/mercadoCambios.comando.js'
import energiaComando from '@/energia/energia.comando.js'
import climaComando from '@/clima/clima.comando.js'
import rigiComando from '@/rigi/rigi.comando.js'
import bcraSeriesComando from '@/finanzas/bcra-series/bcraSeries.comando.js'
import seguridadComando from '@/seguridad/seguridad.comando.js'
import { cronFeriados } from '@/feriados/feriados.cron.js'
import { cronFeriadosBancarios } from '@/feriados-bancarios/feriadosBancarios.cron.js'
import { cronCotizaciones } from '@/cotizaciones/cotizaciones.cron.js'
import { cronFinanzas } from '@/finanzas/finanzas.cron.js'
import fci from '@/finanzas/fci/fci.comando.js'
import fciIA from '@/finanzas/fci/fciIA.comando.js'
import riesgoPais from '@/finanzas/indices/riesgo-pais/riesgoPais.comando.js'
import confianzaGobierno from '@/politica/indices/confianza-gobierno/confianzaGobierno.comando.js'
import rendimientos from '@/finanzas/rendimientos/rendimientos.comando.js'
import criptopesos from '@/finanzas/criptopesos/criptopesos.comando.js'
import plazoFijoComando from '@/finanzas/tasas/plazo-fijo/plazoFijo.comando.js'
import plazoFijoPrecancelableComando from '@/finanzas/tasas/plazo-fijo-precancelable/plazoFijoPrecancelable.comando.js'
import plazoFijoUvaPagoPeriodicoComando from '@/finanzas/tasas/plazo-fijo-uva-pago-periodico/plazoFijoUvaPagoPeriodico.comando.js'
import plazoFijoUsdComando from '@/finanzas/tasas/plazo-fijo-usd/plazoFijoUsd.comando.js'
import letrasComando from '@/finanzas/letras/letras.comando.js'
import ejecutarBonosCer from '@/finanzas/bonos-cer/bonosCer.comando.js'
import ejecucionProvincialComando, {
  cerComando,
} from '@/finanzas/provincias/ejecucion/ejecucion.comando.js'
import presupuestoNacionalComando from '@/finanzas/presupuesto/presupuestoNacional.comando.js'
import proyectoPresupuestoComando from '@/finanzas/presupuesto/proyectoPresupuesto.comando.js'
import ejecutarRemesas from '@/finanzas/remesas/remesas.comando.js'
import ejecutarComisionesCobro from '@/finanzas/cobros/comisiones/comisiones-cobro.comando.js'
import ejecutarComisionesBancos from '@/finanzas/bancos/comisiones/comisiones-bancos.comando.js'
import ejecutarComisionesBrokers from '@/finanzas/brokers/comisiones/comisiones-brokers.comando.js'
import ejecutarAlternativasFal, {
  ejecutarRegistroCnvFal,
} from '@/finanzas/fal/fal.comando.js'
import ejecutarBalances, {
  ejecutarBalancesHistorico,
  ejecutarBalancesReprocesar,
} from '@/finanzas/balances/balances.comando.js'
import ejecutarProveedoresMcp from '@/finanzas/mcp/mcp.comando.js'
import cuentasRemuneradasUsdComando from '@/finanzas/cuentas-remuneradas-usd/cuentas-remuneradas-usd.comando.js'
import prestamosPersonalesComando from '@/finanzas/creditos/prestamos-personales/prestamos-personales.comando.js'
import prestamosPersonalesBcraComando from '@/finanzas/creditos/prestamos-personales-bcra/prestamos-personales-bcra.comando.js'
import remComando from '@/finanzas/rem/rem.comando.js'
import fondosFciComando from '@/finanzas/fci/fondos/fondos.comando.js'
import {
  runCafciFresh,
  parseFreshArgs,
} from '../apps/cafci-worker/src/runCafciFresh.js'
import presidentesComando from '@/presidentes/presidentes.comando.js'
import deployComparatasas from '@/deploy/comparatasas.comando.js'
import { actualizarOpenApiAño } from '@/utils/actualizarOpenApiAño.js'

const predefinidos = {
  diario: [
    '/v1/cotizaciones',
    '/v1/finanzas',
    '/v1/finanzas/bcra/series',
    '/v1/politica/indices/confianza-gobierno',
    '/v1/elecciones/encuestas',
  ],
  mensual: [
    '/v1/feriados',
    '/v1/feriados-bancarios',
    '/v1/geo',
    '/v1/finanzas/cuentas-remuneradas-usd',
    '/v1/finanzas/remesas',
    '/v1/finanzas/cobros/comisiones',
    '/v1/finanzas/brokers/comisiones',
    '/v1/finanzas/fal',
    '/v1/finanzas/mcp',
    '/v1/politica/indices/confianza-gobierno',
  ],
  fci: ['/v1/finanzas/fci'],
  'fci-fondos': ['/v1/finanzas/fci/fondos'],
  fciIA: ['/v1/finanzas/fciIA'],
  riesgoPais: ['/v1/finanzas/riesgo-pais'],
  confianzaGobierno: ['/v1/politica/indices/confianza-gobierno'],
  rendimientos: ['/v1/finanzas/rendimientos'],
  criptopesos: ['/v1/finanzas/criptopesos'],
  rem: ['/v1/finanzas/rem'],
  actualizarOpenApiAño: ['actualizar-openapi-year'],
  semanal: [
    '/v1/seguridad/delitos',
    '/v1/eph',
    '/v1/eph/ingresos',
    '/v1/eph/mercado-trabajo/perfil',
    '/v1/finanzas/indices/ipc',
    '/v1/finanzas/indices/ipc/precios-promedio',
    '/v1/finanzas/indices/sipm',
    '/v1/finanzas/indices/icc',
    '/v1/finanzas/indices/canastas',
    '/v1/comercio-exterior',
    '/v1/comercio-exterior/provincias',
    '/v1/actividad/provincias',
    '/v1/actividad/emae',
    '/v1/actividad/ipi',
    '/v1/actividad/isac',
    '/v1/actividad/generacion-ingreso',
    '/v1/consumo/supermercados',
    '/v1/turismo',
    '/v1/sector-externo',
    '/v1/sector-externo/balance-cambiario',
    '/v1/sector-externo/mercado-cambios',
    'fal-cnv',
  ],
  energia: ['/v1/energia'],
  clima: ['/v1/clima'],
  rigi: ['/v1/rigi'],
}

export async function iniciar(comando) {
  const comandoDesdeArgumento = comando === undefined

  comando = comando || process.argv[2]

  if (comandoDesdeArgumento) {
    console.log('Comando: ' + comando)
  } else {
    console.log("\tComando: '" + comando + "'")
  }

  switch (comando) {
    case 'diario':
    case 'mensual':
    case 'semanal':
    case 'fci':
    case 'fci-fondos':
    case 'fciIA':
    case 'riesgoPais':
    case 'confianzaGobierno':
    case 'rendimientos':
    case 'criptopesos':
    case 'rem':
    case 'energia':
    case 'clima':
    case 'rigi':
      for (const path of predefinidos[comando]) {
        console.log('- ' + path)
        await iniciar(path)
      }
      break

    case '/v1/geo':
    case '/v1/geo/departamentos':
    case '/v1/geo/provincias':
    case '/v1/geo/poblacion/departamentos':
      await geoComando()
      break

    case '/v1/geo/barrios-populares':
    case '/v1/geo/barrios-populares/puntos':
      await barriosPopularesComando()
      break

    case '/v1/censo/2022/educacion':
    case '/v1/censo/2022/educacion/departamentos':
    case '/v1/censo/2022/educacion/25-y-mas':
    case '/v1/censo/2022/educacion/25-y-mas/departamentos':
      await educacionCensoComando()
      break

    case '/v1/censo/2022/hogares/servicios':
    case '/v1/censo/2022/hogares/servicios/departamentos':
      await hogaresCensoComando()
      break

    case '/v1/censo/2022/poblacion':
    case '/v1/censo/2022/poblacion/departamentos':
      await poblacionCensoComando()
      break

    case '/v1/censo/2022/trabajo':
    case '/v1/censo/2022/trabajo/departamentos':
      await trabajoCensoComando()
      break

    case '/v1/elecciones': {
      const opcion = nombre =>
        process.argv
          .find(argumento => argumento.startsWith(`--${nombre}=`))
          ?.slice(nombre.length + 3)
      await eleccionesComando({
        directorio: opcion('directorio'),
        solo: opcion('solo'),
      })
      break
    }

    case '/v1/elecciones/calendario':
      await registroEleccionesComando()
      break

    case '/v1/elecciones/encuestas':
      await encuestasComando()
      break

    case '/v1/eph':
      await ephComando()
      break

    case '/v1/eph/pobreza':
    case '/v1/eph/pobreza/series':
      await pobrezaEphComando()
      break

    case '/v1/eph/mercado-trabajo':
    case '/v1/eph/mercado-trabajo/series':
      await mercadoEphComando()
      break

    case '/v1/eph/mercado-trabajo/perfil':
    case '/v1/eph/mercado-trabajo/poblacion':
    case '/v1/eph/mercado-trabajo/grupos':
    case '/v1/eph/mercado-trabajo/ocupados':
    case '/v1/eph/mercado-trabajo/desocupados':
    case '/v1/eph/mercado-trabajo/informalidad':
      await perfilEphComando()
      break

    case '/v1/eph/ingresos':
    case '/v1/eph/ingresos/meta':
    case '/v1/eph/ingresos/deciles':
    case '/v1/eph/ingresos/desigualdad':
    case '/v1/eph/ingresos/regiones':
      await ingresosEphComando()
      break

    case '/v1/finanzas/indices/ipc':
    case '/v1/finanzas/indices/ipc/series':
    case '/v1/finanzas/indices/salarios':
      await ipcComando()
      break

    case '/v1/finanzas/indices/ipc/precios-promedio':
    case '/v1/finanzas/indices/ipc/precios-promedio/series':
      await preciosPromedioComando()
      break

    case '/v1/finanzas/indices/sipm':
    case '/v1/finanzas/indices/sipm/aperturas':
    case '/v1/finanzas/indices/sipm/aperturas/recientes':
    case '/v1/finanzas/indices/sipm/meta':
      await sipmComando()
      break

    case '/v1/finanzas/indices/icc':
    case '/v1/finanzas/indices/icc/meta':
      await iccComando()
      break

    case '/v1/finanzas/indices/canastas':
    case '/v1/finanzas/indices/canastas/meta':
    case '/v1/finanzas/indices/canastas/hogares':
    case '/v1/finanzas/indices/canasta-crianza':
      await canastasComando()
      break

    case '/v1/comercio-exterior':
    case '/v1/comercio-exterior/paises/anual':
    case '/v1/comercio-exterior/paises/mensual':
    case '/v1/comercio-exterior/rubros/anual':
      await comercioExteriorComando()
      break

    case '/v1/comercio-exterior/provincias':
    case '/v1/comercio-exterior/provincias/anual':
    case '/v1/comercio-exterior/provincias/semestral':
    case '/v1/comercio-exterior/provincias/destinos':
    case '/v1/comercio-exterior/provincias/productos':
      await provinciasOpexComando()
      break

    case '/v1/actividad/provincias':
    case '/v1/actividad/provincias/vab':
    case '/v1/actividad/provincias/sectores':
    case '/v1/actividad/provincias/ramas':
      await provinciasVabComando()
      break

    case '/v1/actividad/emae':
    case '/v1/actividad/emae/sectores':
    case '/v1/actividad/emae/meta':
      await emaeComando()
      break

    case '/v1/actividad/ipi':
    case '/v1/actividad/ipi/manufacturero':
    case '/v1/actividad/ipi/manufacturero/divisiones':
    case '/v1/actividad/ipi/minero':
    case '/v1/actividad/ipi/minero/desglose':
    case '/v1/actividad/ipi/meta':
      await ipiComando()
      break

    case '/v1/actividad/isac':
    case '/v1/actividad/isac/insumos':
    case '/v1/actividad/isac/meta':
      await isacComando()
      break

    case '/v1/actividad/generacion-ingreso':
    case '/v1/actividad/generacion-ingreso/puestos':
    case '/v1/actividad/generacion-ingreso/ingresos':
      await generacionIngresoComando()
      break

    case '/v1/consumo/supermercados':
    case '/v1/consumo/supermercados/ventas':
    case '/v1/consumo/supermercados/provincias':
    case '/v1/consumo/autoservicios-mayoristas/ventas':
      await consumoComando()
      break

    case '/v1/turismo':
    case '/v1/turismo/meta':
    case '/v1/turismo/hoteleria/regiones':
    case '/v1/turismo/hoteleria/destinos':
    case '/v1/turismo/internacional':
      await turismoComando()
      break

    case '/v1/sector-externo':
    case '/v1/sector-externo/meta':
    case '/v1/sector-externo/balanza-pagos':
    case '/v1/sector-externo/balanza-pagos/servicios':
    case '/v1/sector-externo/deuda-externa':
    case '/v1/sector-externo/posicion-inversion':
      await sectorExternoComando()
      break

    case '/v1/sector-externo/balance-cambiario':
    case '/v1/sector-externo/balance-cambiario/conceptos':
    case '/v1/sector-externo/balance-cambiario/meta':
      await balanceCambiarioComando()
      break

    case '/v1/sector-externo/mercado-cambios':
    case '/v1/sector-externo/mercado-cambios/conceptos':
    case '/v1/sector-externo/mercado-cambios/meta':
    case '/v1/sector-externo/mercado-cambios/sectores':
      await mercadoCambiosComando()
      break

    case '/v1/energia':
    case '/v1/energia/meta':
    case '/v1/energia/demanda':
    case '/v1/energia/generacion':
    case '/v1/energia/regiones':
    case '/v1/energia/embalses':
    case '/v1/energia/embalses/serie':
    case '/v1/energia/embalses/caudales-programados':
    case '/v1/energia/embalses/meta':
      await energiaComando()
      break

    case '/v1/clima':
    case '/v1/clima/meta':
    case '/v1/clima/estado-tiempo':
    case '/v1/clima/pronostico':
    case '/v1/clima/estaciones':
    case '/v1/clima/temperaturas':
      await climaComando()
      break

    case '/v1/rigi':
    case '/v1/rigi/proyectos':
    case '/v1/rigi/evaluacion':
      await rigiComando()
      break

    case '/v1/seguridad':
    case '/v1/seguridad/delitos':
    case '/v1/seguridad/delitos/departamentos':
      await seguridadComando({
        forzar: process.argv.includes('--forzar'),
      })
      break

    case '/v1/feriados':
      await cronFeriados()
      break

    case '/v1/feriados-bancarios':
      await cronFeriadosBancarios()
      break

    case '/v1/cotizaciones':
      await cronCotizaciones()
      break

    case '/v1/finanzas':
      await cronFinanzas()
      break

    case '/v1/finanzas/fci':
      await fci()
      break

    case '/v1/finanzas/fci/fondos':
      await fondosFciComando()
      break

    case 'cafci-fresh':
      await runCafciFresh(parseFreshArgs(process.argv.slice(3)))
      break

    case '/v1/finanzas/fciIA':
      await fciIA()
      break

    case '/v1/finanzas/riesgo-pais':
      await riesgoPais()
      break

    case '/v1/politica/indices/confianza-gobierno':
      await confianzaGobierno()
      break

    case '/v1/finanzas/rendimientos':
      await rendimientos()
      break

    case '/v1/finanzas/criptopesos':
      await criptopesos()
      break

    case '/v1/finanzas/plazo-fijo':
      await plazoFijoComando()
      break

    case '/v1/finanzas/tasas/plazo-fijo-precancelable':
      await plazoFijoPrecancelableComando()
      break

    case '/v1/finanzas/tasas/plazo-fijo-uva-pago-periodico':
      await plazoFijoUvaPagoPeriodicoComando()
      break

    case '/v1/finanzas/tasas/plazo-fijo-usd':
      await plazoFijoUsdComando()
      break

    case '/v1/finanzas/letras':
      await letrasComando()
      break

    case '/v1/finanzas/bonos-cer':
      await ejecutarBonosCer()
      break

    case '/v1/finanzas/indices/cer':
      await cerComando()
      break

    case '/v1/finanzas/bcra/series':
      await bcraSeriesComando()
      break

    case '/v1/finanzas/provincias/ejecucion':
      await ejecucionProvincialComando()
      break

    case '/v1/finanzas/presupuesto':
      await presupuestoNacionalComando()
      await proyectoPresupuestoComando()
      break

    case '/v1/finanzas/presupuesto/ejecucion':
    case '/v1/finanzas/presupuesto/finalidad':
    case '/v1/finanzas/presupuesto/provincias':
      await presupuestoNacionalComando()
      break

    case '/v1/finanzas/presupuesto/proyecto':
    case '/v1/finanzas/presupuesto/proyecto/finalidad':
    case '/v1/finanzas/presupuesto/proyecto/jurisdicciones':
    case '/v1/finanzas/presupuesto/proyecto/incisos':
    case '/v1/finanzas/presupuesto/proyecto/recursos':
    case '/v1/finanzas/presupuesto/proyecto/ninez':
      await proyectoPresupuestoComando()
      break

    case '/v1/finanzas/cuentas-remuneradas-usd':
      await cuentasRemuneradasUsdComando()
      break

    case '/v1/finanzas/creditos/prestamosPersonales':
      await prestamosPersonalesComando()
      break

    case '/v1/finanzas/creditos/prestamosPersonalesBcra':
      await prestamosPersonalesBcraComando()
      break

    case '/v1/finanzas/remesas':
      await ejecutarRemesas()
      break

    case '/v1/finanzas/cobros/comisiones':
      await ejecutarComisionesCobro()
      break

    case '/v1/finanzas/bancos/comisiones':
      await ejecutarComisionesBancos()
      break

    case '/v1/finanzas/brokers/comisiones':
      await ejecutarComisionesBrokers()
      break

    case '/v1/finanzas/fal':
      await ejecutarAlternativasFal()
      break

    case 'fal-cnv':
      await ejecutarRegistroCnvFal()
      break

    case '/v1/finanzas/balances':
      await ejecutarBalances()
      break

    case 'balances-historico':
      await ejecutarBalancesHistorico()
      break

    case 'balances-reprocesar':
      await ejecutarBalancesReprocesar()
      break

    case '/v1/finanzas/mcp':
      await ejecutarProveedoresMcp()
      break

    case '/v1/finanzas/rem':
      await remComando()
      break

    case '/v1/presidentes':
      await presidentesComando()
      break

    case 'actualizar-openapi-year':
      await actualizarOpenApiAño()
      break

    case 'deploy:comparatasas':
      await deployComparatasas()
      break

    default:
      console.log('No se encontro el comando')
      break
  }

  if (comandoDesdeArgumento) {
    console.log('Finalizado con éxito')
  }
}
