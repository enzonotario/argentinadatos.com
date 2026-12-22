export const ANIO_DESDE = 2018
export const ANIO_HASTA = 2027

export const TIPO_PROYECTO = 'proyecto'

export const FUENTE_PROYECTO =
  'Ministerio de Economía - Oficina Nacional de Presupuesto / Presupuesto Ciudadano'

export const URL_DATOS_ABIERTOS =
  'https://www.argentina.gob.ar/economia/onp/presupuesto-ciudadano-2026/datos-abiertos'

export const URL_ARCHIVOS_BASE =
  'https://www.argentina.gob.ar/sites/default/files'

export const NOTA_PROYECTO =
  'Montos del proyecto de ley de presupuesto, no de la ejecución. 2024 y 2025 no tuvieron ley aprobada: el presupuesto se prorrogó por los decretos 88/2023 y 1131/2024. 2027 fue sancionada por el Congreso el 22/12/2026 y está pendiente de promulgación. Los montos publicados de 2027 siguen siendo los del proyecto: no incluyen los cambios del Senado, como el financiamiento universitario de $9,3 billones. El promedio anual del CER no está disponible para 2027. Los recursos excluyen contribuciones figurativas cuando el archivo las publica; esas filas se informan aparte.'

export const NOTA_LEY =
  'leyAprobada es false en 2024 y 2025 porque el presupuesto se prorrogó por decreto, y true en los años con ley, incluido 2027. tramite describe el estado legislativo cuando aún no hay ley, o una nota cuando la ley está sancionada y pendiente de promulgación; en los demás años es null. creditoInicialEjecucion y devengado salen de la serie de ejecución cuando ese año ya está publicado.'

export const TRAMITE_2027 =
  'Sancionada por el Congreso el 22/12/2026, pendiente de promulgación. Los montos son los del proyecto: no incluyen los cambios del Senado, como el financiamiento universitario de $9,3 billones.'

/** Year → legislative status. Update this map when a bill is approved, rejected or moves in Congress. */
export const ESTADO_LEY_POR_ANIO = {
  2024: { leyAprobada: false, tramite: null },
  2025: { leyAprobada: false, tramite: null },
  2027: { leyAprobada: true, tramite: TRAMITE_2027 },
}

export const NOTA_RECURSOS =
  'Los tipos de recursos suman el crédito de recursos del proyecto. Las contribuciones figurativas (tipo 41 y nombres equivalentes) se excluyen del total y se publican en figurativas cuando el archivo las incluye, como en 2018-2020.'

export const NOTA_NINEZ =
  'Presupuesto 2027 orientado a niñez y adolescencia. creditoPonderado = crédito × ponderador. pctGasto usa el gasto total del proyecto 2027. Los programas se agregan por servicio administrativo y programa, se omiten los créditos en cero y se ordenan por crédito ponderado. Los nombres salen de la apertura programática 2027: el código SAF de Niñez no siempre coincide con el código de entidad de ese archivo, así que el cruce también usa programa y actividad.'

export function estadoLey(anio) {
  return ESTADO_LEY_POR_ANIO[anio] ?? { leyAprobada: true, tramite: null }
}

export function leyAprobada(anio) {
  return estadoLey(anio).leyAprobada
}

export function tramite(anio) {
  return estadoLey(anio).tramite
}

export function urlsAnio(anio) {
  if (anio >= 2018 && anio <= 2024) {
    const yy = String(anio).slice(2)
    const base = `${URL_ARCHIVOS_BASE}/2024/10/pc-proy${yy}`
    return {
      funcion: `${base}-finfun.csv`,
      partida: `${base}-finxobjdelgasto.csv`,
      recursos: `${base}-finrecursosxrubro.csv`,
    }
  }

  if (anio === 2025) {
    return {
      funcion: `${URL_ARCHIVOS_BASE}/data_set_presupuesto_ciudadano_finalidad_funcion.xlsx`,
      partida: `${URL_ARCHIVOS_BASE}/data_set_presupuesto_ciudadano_apertura_inciso.xlsx`,
      recursos: `${URL_ARCHIVOS_BASE}/data_set_presupuesto_ciudadano_recursos.xlsx`,
    }
  }

  if (anio === 2026) {
    return {
      funcion: `${URL_ARCHIVOS_BASE}/data_set_presupuesto_ciudadano_finalidad_funcion_.xlsx`,
      partida: `${URL_ARCHIVOS_BASE}/data_set_presupuesto_ciudadano_apertura_inciso_.xlsx`,
      recursos: `${URL_ARCHIVOS_BASE}/data_set_presupuesto_ciudadano_recursos_.xlsx`,
    }
  }

  if (anio === 2027) {
    return {
      funcion: `${URL_ARCHIVOS_BASE}/data_set_presupuesto_ciudadano_finalidad_funcion_2027.xlsx`,
      partida: `${URL_ARCHIVOS_BASE}/data_set_presupuesto_ciudadano_partida_presupuestaria_2027.xlsx`,
      recursos: `${URL_ARCHIVOS_BASE}/data_set_presupuesto_ciudadano_recursos_2027.xlsx`,
      apertura: `${URL_ARCHIVOS_BASE}/data_set_presupuesto_ciudadano_apertura_2027.xlsx`,
      ninez: `${URL_ARCHIVOS_BASE}/nna_fop2027.xlsx`,
    }
  }

  throw new Error(`Unsupported budget bill year ${anio}`)
}

export function aniosProyecto() {
  const anios = []
  for (let anio = ANIO_DESDE; anio <= ANIO_HASTA; anio++) anios.push(anio)
  return anios
}
