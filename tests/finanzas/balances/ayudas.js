export const CUENTAS = [
  ['1122500', 'EFECTIVO', ' 400.00'],
  ['1999999', 'TOTAL DEL ACTIVO', ' 1000.00'],
  ['2399999', 'TOTAL DEL PASIVO', ' 600.00'],
  ['2299999', 'TOTAL PATRIMONIO NETO', ' 400.00'],
  ['2999999', 'TOTAL DEL PASIVO Y PATRIMONIO NETO', ' 1000.00'],
  ['3049999', 'GANANCIA (PERDIDA) DEL PERIODO', ' -20.00'],
  ['3099999', 'RESULTADO INTEGRAL TOTAL', ' -'],
  ['8000000', 'GANANCIA BASICA POR ACCION', ' 1.25'],
  ['8000003', 'EBIT', ' 30.00'],
  ['8000006', 'LIQUIDEZ', ' 0.86'],
]

export const comoObjetos = filas =>
  filas.map(([codigo, rubro, monto]) => ({ codigo, rubro, monto }))

const filasXml = (filas = CUENTAS) =>
  filas
    .map(
      ([nro, rubro, monto], i) =>
        `<fila identificador="${i}" orden="${i}"><propiedad id="Nro">${nro}</propiedad><propiedad id="Rubro">${rubro}</propiedad><propiedad id="Monto">${monto}</propiedad></fila>`,
    )
    .join('')

export function ficha({
  cierre = '2026-09-30',
  unidad = 'Miles de $',
  tipo = 'Consolidado',
  cuentas = CUENTAS,
} = {}) {
  return `<script>var presentation ='<modeloDatos><relacionesGrid /><entidad id="10001" clave="IdentificacionBalance"><propiedad id="PeriodoBalance">3</propiedad><propiedad id="FechaCierre">${cierre}T03:00:00.000Z</propiedad><propiedad id="FechaDesde" /><propiedad id="TipoBalance">${tipo}</propiedad><propiedad id="Moneda">7</propiedad><propiedad id="UnidadMedida">${unidad}</propiedad><propiedad id="NormasContablesAplicadas">NIIF</propiedad></entidad><entidad id="10008" clave="Otros Datos Balance"><propiedad id="ODBCantidadAcciones">639.413.408</propiedad><propiedad id="ODCCantidadEmpleados">8.025</propiedad><propiedad id="ODBNombreAuditor">PEREZ</propiedad><propiedad id="ODBRazonSocialEstudioAuditor">Price &amp; Co.</propiedad></entidad><entidad id="10013" clave="Estados Contables Cuentas">${filasXml(cuentas)}</entidad></modeloDatos>';</script>`
}

export const FICHA_PYME = `<modeloDatos><entidad id="10001" clave="Identificación del Balance"><propiedad id="PeBal">1</propiedad><propiedad id="TiBal" etiqueta="Consolidado">2</propiedad><propiedad id="Mon" etiqueta="Lek (Albania)">7</propiedad><propiedad id="UniMed">$</propiedad><propiedad id="NoCoAp">NCP</propiedad><propiedad id="FeCiBal">2025-12-31T03:00:00.000Z</propiedad></entidad><entidad id="10003" clave="Auditor"><propiedad id="NomAu">GOMEZ</propiedad><propiedad id="RSEsPerAu">ESTUDIO</propiedad></entidad><entidad id="10005" clave="Estados Financieros">${filasXml()}</entidad></modeloDatos>`

export function listado(...filas) {
  return `<h3>Información Financiera</h3><table><tr><th>FECHA</th></tr>${filas
    .map(
      ({
        id,
        fecha = '26 nov. 2026',
        hora = '18:46',
        descripcion = 'NORMA CONTABLE: NIIF - TIPO BALANCE: CONSOLIDADO - PERIODICIDAD: 3 - FECHA CIERRE: 2026-09-30 - ESTADOS CONTABLES - NIIF',
      }) =>
        `<tr>\n<td>\n ${fecha}\n</td><td>${hora}</td><td>${descripcion}</td><td>${id}</td><td><a href="https://aif2.cnv.gov.ar/presentations/publicview/guid-${id}"><i>x</i></a></td><td><a href="/SitioWeb/Reportes/EstadosContables?presentacionId=${id}&amp;cucnv=1">x</a></td></tr>`,
    )
    .join('')}</table>`
}

export function presentacion(extra = {}) {
  return {
    id: 1,
    guid: 'guid-1',
    fechaPublicacion: '2026-11-26T18:46:00-03:00',
    formulario: 'niif',
    tipo: 'consolidado',
    periodicidad: 'trimestral',
    fechaCierre: '2026-09-30',
    fechaDesde: null,
    fechaHasta: null,
    moneda: '7',
    unidad: 'Miles de $',
    norma: 'NIIF',
    extras: {
      empleados: 10,
      cantidadAcciones: null,
      auditor: 'PEREZ',
      estudioAuditor: null,
    },
    cuentas: comoObjetos(CUENTAS),
    ...extra,
  }
}
