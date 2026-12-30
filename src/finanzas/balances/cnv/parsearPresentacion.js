import { load } from 'cheerio'
import { periodicidad, tipoBalance } from './parsearListado.js'

// En el formulario PyME el tipo es un código y su etiqueta no es confiable.
const TIPOS_PYME = { 1: 'consolidado', 2: 'individual' }
const TOTAL_ACTIVO = '1999999'
const CLAVES_CUENTAS = ['Estados Contables Cuentas', 'Estados Financieros']

export function extraerXml(html) {
  const inicio = html.indexOf('<modeloDatos')
  const fin = html.indexOf('</modeloDatos>', inicio)
  if (inicio === -1 || fin === -1) return null

  return html
    .slice(inicio, fin + '</modeloDatos>'.length)
    .replace(/\\u([0-9a-f]{4})/gi, (_, h) =>
      String.fromCharCode(parseInt(h, 16)),
    )
    .replace(/\\(['"/\\])/g, '$1')
}

function fecha(valor) {
  return valor?.match(/^\d{4}-\d{2}-\d{2}/)?.[0] ?? null
}

/**
 * Algunas empresas acumulan en el envío los juegos de cuentas de períodos
 * anteriores: el que corresponde a la presentación es el último.
 */
function ultimoJuego(cuentas) {
  const codigos = cuentas.map(cuenta => cuenta.codigo)
  if (codigos.indexOf(TOTAL_ACTIVO) === codigos.lastIndexOf(TOTAL_ACTIVO)) {
    return cuentas
  }
  return cuentas.slice(codigos.lastIndexOf(codigos[0]))
}

/** Interpreta el XML de una presentación. Los datos ausentes quedan en null. */
export function parsearPresentacion(xml) {
  const $ = load(xml, { xmlMode: true })
  const texto = (raiz, ...ids) => {
    for (const id of ids) {
      const valor = raiz.find(`propiedad[id="${id}"]`).first().text().trim()
      if (valor) return valor
    }
    return null
  }
  const entidad = (...claves) =>
    $('entidad').filter((_, e) => claves.includes($(e).attr('clave')))
  const entero = valor => {
    const digitos = valor?.replace(/[.,]\d{1,2}$/, '').replace(/[.,\s]/g, '')
    return digitos && /^\d+$/.test(digitos) ? Number(digitos) : null
  }

  const identificacion = entidad(
    'IdentificacionBalance',
    'Identificación del Balance',
  )
  if (!identificacion.length) {
    throw new Error('La presentación no tiene identificación del balance')
  }

  const otros = entidad('Otros Datos Balance')
  const auditor = entidad('Otros Datos Balance', 'Auditor')

  return {
    tipo:
      tipoBalance(texto(identificacion, 'TipoBalance')) ??
      TIPOS_PYME[texto(identificacion, 'TiBal')] ??
      null,
    periodicidad: periodicidad(
      texto(identificacion, 'PeriodoBalance', 'PeBal'),
    ),
    fechaCierre: fecha(texto(identificacion, 'FechaCierre', 'FeCiBal')),
    fechaDesde: fecha(texto(identificacion, 'FechaDesde')),
    fechaHasta: fecha(texto(identificacion, 'FechaHasta')),
    moneda: texto(identificacion, 'Moneda', 'Mon'),
    unidad: texto(identificacion, 'UnidadMedida', 'UniMed'),
    norma: texto(identificacion, 'NormasContablesAplicadas', 'NoCoAp'),
    extras: {
      empleados: entero(texto(otros, 'ODCCantidadEmpleados')),
      cantidadAcciones: entero(texto(otros, 'ODBCantidadAcciones')),
      auditor: texto(auditor, 'ODBNombreAuditor', 'NomAu'),
      estudioAuditor: texto(
        auditor,
        'ODBRazonSocialEstudioAuditor',
        'RSEsPerAu',
      ),
    },
    cuentas: ultimoJuego(
      entidad(...CLAVES_CUENTAS)
        .find('fila')
        .toArray()
        .map(fila => ({
          codigo: texto($(fila), 'Nro')?.replace(/["\s]/g, ''),
          rubro: texto($(fila), 'Rubro')?.replace(/\s+/g, ' ') ?? null,
          monto: texto($(fila), 'Monto'),
        }))
        .filter(cuenta => /^\d+$/.test(cuenta.codigo ?? '')),
    ),
  }
}
