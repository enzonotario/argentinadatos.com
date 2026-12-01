import { logGrupo, logMensaje } from '@/log.js'
import { crearAlternativaFal } from './crearAlternativaFal.js'
import { fetchTextoFal } from './fetchTextoFal.js'

export const UALA_FAL_URL = 'https://ualafondos.com.ar/ualintec-fal'

const log = logGrupo({
  fuente: 'extraerUalaFal',
  tipo: 'extraccion',
})

/**
 * @param {string} texto
 */
export function parsearUalaFal(texto) {
  const t = String(texto)
  const gerente = t.match(/Ual[aá] Fondos S\.A\.U\./i)
  const depositaria = t.match(/Banco de Valores S\.A\./i)
  const esUala =
    /Ualintec FAL/i.test(t) &&
    gerente &&
    /Fondo de Asistencia Laboral|\bFAL\b/i.test(t) &&
    /fondo com[uú]n de inversi[oó]n/i.test(t) &&
    /Honorario de 1\s*% anual|honorario de administraci[oó]n del\s*1\s*% anual/i.test(
      t,
    )

  if (!esUala) return []

  const citaTopeLegal = /tope m[aá]ximo que fija la ley/i.test(t)

  return [
    crearAlternativaFal({
      entidad: 'uala-fondos',
      nombreComercial: 'Ualá Fondos',
      plan: 'ualintec-fal',
      nombrePlan: 'Ualintec FAL',
      vehiculo: 'fci_abierto',
      sociedadGerente: gerente[0],
      sociedadDepositaria: depositaria ? depositaria[0] : null,
      comisionAnual: 0.01,
      horizonte: /por encima de la inflaci[oó]n/i.test(t) ? 'inflacion' : null,
      canal: /dej[aá]nos tus datos|te contactamos|te escribe|falForm/i.test(t)
        ? 'formulario'
        : null,
      enlace: UALA_FAL_URL,
      condiciones:
        'Honorario de administración 1% anual sobre el patrimonio, descontado del valor de la cuota. Coincide con el tope legal.',
      metadata: {
        fuenteUrl: UALA_FAL_URL,
        ...(citaTopeLegal ? { topeLegalAnual: 0.01 } : {}),
      },
    }),
  ]
}

export async function extraerUalaFal() {
  const texto = await fetchTextoFal(UALA_FAL_URL, log)
  const filas = parsearUalaFal(texto)

  logMensaje(log, 'Ualá Fondos FAL parseado', { filas: filas.length })

  return filas
}
