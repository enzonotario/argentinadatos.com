import axios from 'axios'
import {
  enriquecerPlazoFijoConTuPlazoFijo,
  extraerTuPlazoFijoHomebanking,
} from '@/finanzas/tasas/plazo-fijo/extraccion/extraerTuPlazoFijo.js'
import {
  enriquecerPlazoFijoConMacro,
  extraerMacroPlazoFijo,
} from '@/finanzas/tasas/plazo-fijo/extraccion/extraerMacro.js'
import {
  enriquecerPlazoFijoConMasventas,
  extraerMasventasPlazoFijo,
} from '@/finanzas/tasas/plazo-fijo/extraccion/extraerMasventas.js'
import {
  enriquecerPlazoFijoConBancoDelSol,
  extraerBancoDelSolPlazoFijo,
} from '@/finanzas/tasas/plazo-fijo/extraccion/extraerBancoDelSol.js'
import {
  enriquecerPlazoFijoConBancoProvincia,
  extraerBancoProvinciaPlazoFijo,
} from '@/finanzas/tasas/plazo-fijo/extraccion/extraerBancoProvincia.js'
import {
  enriquecerPlazoFijoConBbva,
  extraerBbvaPlazoFijo,
} from '@/finanzas/tasas/plazo-fijo/extraccion/extraerBbva.js'
import { extraerBrubankPlazoFijo } from '@/finanzas/tasas/plazo-fijo/extraccion/extraerBrubank.js'
import { extraerUalaPlazoFijo } from '@/finanzas/tasas/plazo-fijo/extraccion/extraerUala.js'
import { extraerVoiiPlazoFijo } from '@/finanzas/tasas/plazo-fijo/extraccion/extraerVoii.js'
import { extraerCocosPlazoFijo } from '@/finanzas/tasas/plazo-fijo/extraccion/extraerCocos.js'
import { porcentajeADecimal } from '@/finanzas/compartido/utils/tasas.js'
import { logGrupo, logError } from '@/log.js'

const log = logGrupo({
  fuente: 'extraerPlazoFijo',
  tipo: 'extraccion',
})

const URL_PLAZOS_FIJOS_BCRA =
  'https://www.bcra.gob.ar/api/endpoints/plazos-fijos.php'

export function enriquecerPlazoFijoConVoii(items, detalleVoii) {
  if (!detalleVoii) {
    return items
  }

  return items.map(item => {
    if (!item.entidad?.toUpperCase().includes('VOII')) {
      return item
    }

    return {
      ...item,
      ...detalleVoii,
    }
  })
}

export function incorporarBbvaYTuPlazoFijo(
  items,
  detalleBbva,
  registrosTuPlazoFijo,
) {
  const conBbva = enriquecerPlazoFijoConBbva(items, detalleBbva)

  return enriquecerPlazoFijoConTuPlazoFijo(
    conBbva,
    registrosTuPlazoFijo,
    detalleBbva?.tasas?.length ? { omitirEntidades: ['BBVA'] } : {},
  )
}

function agregarSiValido(lista, item) {
  if (!item || Array.isArray(item) || typeof item.entidad !== 'string') {
    return lista
  }
  return [...lista, item]
}

export async function extraerPlazoFijo() {
  const [
    items,
    uala,
    cocos,
    brubank,
    detalleVoii,
    detalleMacro,
    detalleMasventas,
    detalleBancoDelSol,
    detalleBancoProvincia,
    detalleBbva,
    registrosTuPlazoFijo,
  ] = await Promise.all([
    obtenerRespuesta(),
    extraerUalaPlazoFijo(),
    extraerCocosPlazoFijo(),
    extraerBrubankPlazoFijo(),
    extraerVoiiPlazoFijo(),
    extraerMacroPlazoFijo(),
    extraerMasventasPlazoFijo(),
    extraerBancoDelSolPlazoFijo(),
    extraerBancoProvinciaPlazoFijo(),
    extraerBbvaPlazoFijo(),
    extraerTuPlazoFijoHomebanking(),
  ])

  const conVoii = enriquecerPlazoFijoConVoii(items, detalleVoii)
  const conMacro = enriquecerPlazoFijoConMacro(conVoii, detalleMacro)
  const conMasventas = enriquecerPlazoFijoConMasventas(
    conMacro,
    detalleMasventas,
  )
  const conBancoDelSol = enriquecerPlazoFijoConBancoDelSol(
    conMasventas,
    detalleBancoDelSol,
  )
  const conBancoProvincia = enriquecerPlazoFijoConBancoProvincia(
    conBancoDelSol,
    detalleBancoProvincia,
  )
  const enriquecidos = incorporarBbvaYTuPlazoFijo(
    conBancoProvincia,
    detalleBbva,
    registrosTuPlazoFijo,
  )

  return agregarSiValido(
    agregarSiValido(agregarSiValido(enriquecidos, uala), cocos),
    brubank,
  )
}

export async function obtenerRespuesta() {
  try {
    const respuesta = await axios.get(URL_PLAZOS_FIJOS_BCRA)
    const datos = respuesta.data

    if (!datos || !datos.success) {
      logError(
        log,
        new Error('Respuesta inválida de plazos fijos BCRA (success o datos)'),
      )
      return []
    }

    return [...(datos.top10 || []), ...(datos.otros || [])].map(item => ({
      entidad: item.entidad.trim(),
      logo: item.logo_url,
      tnaClientes: porcentajeADecimal(item.tasa_con_relacion),
      tnaNoClientes: porcentajeADecimal(item.tasa_sin_relacion),
      enlace: item.web || null,
    }))
  } catch (error) {
    logError(log, error)
    return []
  }
}
