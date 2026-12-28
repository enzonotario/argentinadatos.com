import { format } from 'date-fns'
import { logGrupo, logMensaje } from '@/log.js'
import {
  calcularTeaDesdeTna,
  redondearTasa,
} from '@/finanzas/compartido/utils/tasas.js'

// Temporal: el blog de Reba está caído. Restaurar la extracción cuando
// vuelvan a publicar la TNA de la cuenta remunerada.
const TNA_REBA = 0.21
const TOPE_REBA = 1000000
const CONDICIONES_REBA = 'Remunera saldos entre $30.000 y $1.000.000.'
const CONDICIONES_CORTO_REBA = 'Entre $30.000 y $1.000.000'

export async function extraerRebaCuentaRemunerada() {
  const log = logGrupo({
    fuente: 'extraerReba',
    tipo: 'cuentaRemunerada',
  })

  const tna = redondearTasa(TNA_REBA)

  logMensaje(log, 'Reba: usando TNA hardcodeada', {
    tna,
    tope: TOPE_REBA,
  })

  return {
    fondo: 'REBA',
    tna,
    tea: calcularTeaDesdeTna(tna),
    tope: TOPE_REBA,
    condiciones: CONDICIONES_REBA,
    condicionesCorto: CONDICIONES_CORTO_REBA,
    fecha: format(new Date(), 'yyyy-MM-dd'),
  }
}
