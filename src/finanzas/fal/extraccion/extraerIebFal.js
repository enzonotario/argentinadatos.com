import { logGrupo, logMensaje } from '@/log.js'
import { crearAlternativaFal } from './crearAlternativaFal.js'
import { fetchTextoFal } from './fetchTextoFal.js'

export const IEB_FAL_URL = 'https://fondofal.com.ar/'

const log = logGrupo({
  fuente: 'extraerIebFal',
  tipo: 'extraccion',
})

/**
 * @param {string} texto
 */
export function parsearIebFal(texto) {
  const t = String(texto)

  if (/IEB FAL Conservador/i.test(t) && /IEB FAL Moderado/i.test(t)) {
    const citaTopeLegal = /tope de honorarios y gastos del 1\s*%/i.test(t)
    const notaComision =
      'La página cita el tope legal del 1% anual y no publica la comisión propia.'
    const base = {
      entidad: 'ieb',
      nombreComercial: 'IEB',
      vehiculo: 'fci_abierto',
      canal: /whatsapp|formulario/i.test(t) ? 'formulario' : null,
      vigenciaDeclarada: /1\s*[°º]?\s*de diciembre/i.test(t)
        ? '2026-12-01'
        : null,
      enlace: IEB_FAL_URL,
      metadata: {
        fuenteUrl: IEB_FAL_URL,
        ...(citaTopeLegal ? { topeLegalAnual: 0.01 } : {}),
      },
    }
    const comision = citaTopeLegal
      ? notaComision
      : 'La página no publica la comisión de administración.'

    return [
      crearAlternativaFal({
        ...base,
        plan: 'conservador',
        nombrePlan: 'IEB FAL Conservador',
        horizonte: 'corto_plazo',
        condiciones: `Prioriza la estabilidad y la disponibilidad del capital. ${comision}`,
      }),
      crearAlternativaFal({
        ...base,
        plan: 'moderado',
        nombrePlan: 'IEB FAL Moderado',
        horizonte: 'mediano_plazo',
        condiciones: `Equilibra rendimiento y estabilidad con bonos en pesos. ${comision}`,
      }),
    ]
  }

  const esIeb =
    /\bIEB\b/.test(t) &&
    /Fondo Com[uú]n de Inversi[oó]n/i.test(t) &&
    /noviembre de 2026/i.test(t) &&
    /Fondo de Asistencia Laboral|FAL/i.test(t)

  if (!esIeb) return []

  return [
    crearAlternativaFal({
      entidad: 'ieb',
      nombreComercial: 'IEB',
      vehiculo: 'fci_abierto',
      canal: /whatsapp|formulario/i.test(t) ? 'formulario' : null,
      vigenciaDeclarada: '2026-11-01',
      enlace: IEB_FAL_URL,
      condiciones: 'La página no publica la comisión de administración.',
      metadata: {
        fuenteUrl: IEB_FAL_URL,
      },
    }),
  ]
}

export async function extraerIebFal() {
  const texto = await fetchTextoFal(IEB_FAL_URL, log)
  const filas = parsearIebFal(texto)

  logMensaje(log, 'IEB FAL parseado', { filas: filas.length })

  return filas
}
