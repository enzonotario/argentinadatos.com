import { fechaActualizado } from '@/actividad/emae/normalizacion/periodos.js'
import {
  FUENTE_CGI,
  METODOLOGIA_CGI,
  PAGINA_CGI,
  SECTORES_CGI,
  UNIDADES_CGI,
} from '@/actividad/generacion-ingreso/catalogo.js'

function sumar(valores) {
  return valores.reduce((total, valor) => total + (valor ?? 0), 0)
}

function difiere(total, partes) {
  const suma = sumar(partes)
  const esperado = total ?? 0
  return Math.abs(suma - esperado) > Math.max(0.01, Math.abs(esperado) * 1e-8)
}

export function inconsistenciasCgi({ puestos, ingresos }) {
  const problemas = []
  for (const fila of puestos) {
    if (
      difiere(fila.puestos, [
        fila.asalariadosRegistrados,
        fila.asalariadosNoRegistrados,
        fila.noAsalariados,
      ])
    ) {
      problemas.push({ ...ubicacion(fila), campo: 'puestos' })
    }
    if (
      difiere(fila.horas, [
        fila.horasAsalariadosRegistrados,
        fila.horasAsalariadosNoRegistrados,
        fila.horasNoAsalariados,
      ])
    ) {
      problemas.push({ ...ubicacion(fila), campo: 'horas' })
    }
  }
  for (const fila of ingresos) {
    if (
      difiere(fila.vab, [
        fila.remuneracionAsalariados,
        fila.ingresoMixtoBruto,
        fila.otrosImpuestosNetos,
        fila.excedenteExplotacionBruto,
      ])
    ) {
      problemas.push({ ...ubicacion(fila), campo: 'vab' })
    }
  }
  return problemas
}

function ubicacion({ periodo, sectorId }) {
  return { periodo, sectorId }
}

export function construirCgi(parseado, { actualizado, fuenteUrl } = {}) {
  const { puestos, ingresos } = parseado
  if (!puestos?.length || !ingresos?.length) {
    throw new Error('INDEC income generation normalization produced no rows')
  }
  const ultimoPeriodo = puestos.at(-1).periodo
  const totales = SECTORES_CGI.filter(sector => sector.tipo === 'total').map(
    sector => sector.id,
  )
  const ultimos = filas =>
    filas.filter(
      fila => fila.periodo === ultimoPeriodo && totales.includes(fila.sectorId),
    )

  return {
    puestos,
    ingresos,
    meta: {
      fuente: FUENTE_CGI,
      fuenteUrl: fuenteUrl || PAGINA_CGI,
      metodologia: METODOLOGIA_CGI,
      actualizado: actualizado || fechaActualizado(),
      ultimoPeriodo,
      cobertura: { desde: puestos[0].periodo, hasta: ultimoPeriodo },
      unidades: UNIDADES_CGI,
      estados: parseado.estados || [],
      ultimo: {
        puestos: ultimos(puestos),
        ingresos: ultimos(ingresos),
      },
      sectores: SECTORES_CGI,
      notas: parseado.notas || [],
    },
  }
}
