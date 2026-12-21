export const PAGINA_SECTOR_EXTERNO =
  'https://www.indec.gob.ar/Nivel4/Tema/3/35/45'
export const PAGINA_CUENTAS_INTERNACIONALES =
  'https://www.indec.gob.ar/Nivel3/Tema/3/35'

export const PATRON_CIN = /cin_(I{1,3}|IV)_(\d{4})\.xls/i

export const URL_CIN_FALLBACK =
  'https://www.indec.gob.ar/ftp/cuadros/economia/cin_II_2026.xls'

export const URL_METODOLOGIA =
  'https://www.indec.gob.ar/ftp/cuadros/economia/bdp_pii_de_metodologia_23.pdf'

export const FUENTE_SECTOR_EXTERNO =
  'INDEC. Balanza de pagos, posición de inversión internacional y deuda externa (cuentas internacionales, MBP6). Anexo trimestral cin_{trimestre}_{año}.xls.'

export const UNIDAD_SECTOR_EXTERNO = 'millones de dólares estadounidenses'

export const METODOLOGIA_SECTOR_EXTERNO =
  'INDEC publica las cuentas internacionales en un único anexo trimestral siguiendo el Manual de Balanza de Pagos y Posición de Inversión Internacional, sexta edición (MBP6). Los montos están en millones de dólares estadounidenses. fecha usa el formato YYYY-Qn. Un asterisco en el cuadro marca dato provisorio (provisorio: true). En la presentación argentina, cuentaCorriente + cuentaCapital + erroresOmisiones equivale a cuentaFinanciera; variacionReservas es la línea 3.5 Activos de reserva de la cuenta financiera. Deuda externa bruta a valor nominal: sectorId gobierno-general, banco-central, sociedades-depositos, otros-sectores (otras sociedades financieras más sociedades no financieras, hogares e ISFLSH), inversion-directa (crédito entre empresas) y total. La posición de inversión internacional se publica a valor de mercado: neta = activos − pasivos. El cuadro 15 trae saldos anuales a fin de año para 2006-2015 (publicados como YYYY-Q4) y saldos trimestrales desde 2016. Un valor null indica celda vacía o no publicada. Metodología INDEC n.º 23: https://www.indec.gob.ar/ftp/cuadros/economia/bdp_pii_de_metodologia_23.pdf. Fuente: https://www.indec.gob.ar/Nivel4/Tema/3/35/45'

export const ROMANOS_TRIMESTRE = {
  I: 1,
  II: 2,
  III: 3,
  IV: 4,
}

export const SECTORES_DEUDA = [
  { id: 'total', nombre: 'Total' },
  { id: 'gobierno-general', nombre: 'Gobierno general' },
  { id: 'banco-central', nombre: 'Banco central' },
  {
    id: 'sociedades-depositos',
    nombre: 'Sociedades captadoras de depósitos, excepto el banco central',
  },
  { id: 'otros-sectores', nombre: 'Otros sectores' },
  {
    id: 'inversion-directa',
    nombre: 'Inversión directa: crédito entre empresas',
  },
]

export const SERVICIOS_BP = [
  {
    id: 'manufactura',
    nombre:
      'Servicios de manufactura sobre insumos físicos pertenecientes a otros',
    codigo: '1.A.b.1',
  },
  {
    id: 'mantenimiento',
    nombre: 'Servicios de mantenimiento y reparaciones n.i.o.p.',
    codigo: '1.A.b.2',
  },
  { id: 'transporte', nombre: 'Transporte', codigo: '1.A.b.3' },
  { id: 'viajes', nombre: 'Viajes', codigo: '1.A.b.4' },
  { id: 'construccion', nombre: 'Construcción', codigo: '1.A.b.5' },
  {
    id: 'seguros-pensiones',
    nombre: 'Servicios de seguros y pensiones',
    codigo: '1.A.b.6',
  },
  { id: 'financieros', nombre: 'Servicios financieros', codigo: '1.A.b.7' },
  {
    id: 'propiedad-intelectual',
    nombre: 'Cargos por el uso de la propiedad intelectual n.i.o.p.',
    codigo: '1.A.b.8',
  },
  {
    id: 'telecomunicaciones-informatica',
    nombre: 'Servicios de telecomunicaciones, informática y de información',
    codigo: '1.A.b.9',
  },
  {
    id: 'otros-empresariales',
    nombre: 'Otros servicios empresariales',
    codigo: '1.A.b.10',
  },
  {
    id: 'personales-culturales',
    nombre: 'Servicios personales, culturales y recreativos',
    codigo: '1.A.b.11',
  },
  {
    id: 'gobierno',
    nombre: 'Bienes y servicios del gobierno, n.i.o.p.',
    codigo: '1.A.b.12',
  },
]
